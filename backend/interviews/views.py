import logging
import os
import tempfile
import requests
from django.db import transaction
from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from resumes.models import Resume
from .models import InterviewQuestion, InterviewSession
from .serializers import StartInterviewSerializer, SessionSerializer
from .services import generate_questions
import os
import tempfile
from rest_framework.parsers import MultiPartParser, FormParser
from .services import transcribe_audio
from .models import InterviewAnswer
from .serializers import AnswerSerializer
from .services import evaluate_answer
from .notifications import notify_completed

logger = logging.getLogger(__name__)

class AIUnavailable(APIException):
    status_code = 503
    default_detail = "Question generation failed; check Ollama and retry."


class InterviewSessionListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        sessions = (
            InterviewSession.objects.filter(user=request.user)
            .prefetch_related("questions__answer")
            .order_by("id")
        )
        return Response(SessionSerializer(sessions, many=True).data)

    def post(self, request):
        serializer = StartInterviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        resume = Resume.objects.filter(
            id=data["resume_id"], user=request.user, status="complete"
        ).first()
        if not resume:
            return Response({"detail": "Completed resume not found."}, status=404)

        try:
            questions = generate_questions(
                resume, data["role"], data["difficulty"], data["question_count"]
            )
            with transaction.atomic():
                session = InterviewSession.objects.create(
                    user=request.user,
                    resume=resume,
                    role=data["role"],
                    difficulty=data["difficulty"],
                )
                InterviewQuestion.objects.bulk_create([
                    InterviewQuestion(
                        session=session,
                        order=index,
                        prompt=item["prompt"],
                        topic=item["topic"],
                    )
                    for index, item in enumerate(questions, start=1)
                ])
        except (requests.RequestException, ValueError, KeyError) as exc:
            raise AIUnavailable() from exc

        return Response(SessionSerializer(session).data, status=status.HTTP_201_CREATED)

class TranscribeAudioView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        audio = request.FILES.get("audio")
        allowed = {".webm", ".wav", ".ogg", ".mp4"}
        ext = os.path.splitext(audio.name)[1].lower() if audio else ""

        if not audio or ext not in allowed:
            return Response({"detail": "Upload a WebM, WAV, OGG, or MP4 audio file."}, status=400)
        if audio.size > 20 * 1024 * 1024:
            return Response({"detail": "Audio must be 20 MB or smaller."}, status=400)

        path = None
        try:
            with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as temp:
                for chunk in audio.chunks():
                    temp.write(chunk)
                path = temp.name
            return Response(transcribe_audio(path))
        except Exception:
            logger.exception("Whisper transcription failed")
            return Response({"detail": "Transcription failed. Check Whisper installation and retry."}, status=503)
        finally:
            if path and os.path.exists(path):
                os.remove(path)

class EvaluateAnswerView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, session_id):
        question_id = request.data.get("question_id")
        transcript = request.data.get("transcript", "").strip()

        if not transcript:
            return Response({"detail": "Transcript is required."}, status=400)

        question = InterviewQuestion.objects.filter(
            id=question_id,
            session_id=session_id,
            session__user=request.user,
        ).first()
        if not question:
            return Response({"detail": "Question not found."}, status=404)

        try:
            scores = evaluate_answer(question, transcript)
        except (requests.RequestException, ValueError, KeyError):
            return Response({"detail": "AI evaluation failed. Check Ollama and retry."}, status=503)

        with transaction.atomic():
            session = InterviewSession.objects.select_for_update().get(
                pk=session_id, user=request.user
            )
            answer, _ = InterviewAnswer.objects.update_or_create(
                question=question,
                defaults={
                    "transcript": transcript,
                    "scores": scores,
                    "feedback": scores["feedback"],
                },
            )

            if session.status != "completed" and not session.questions.filter(
                answer__isnull=True
            ).exists():
                session.status = "completed"
                session.save(update_fields=["status"])
                transaction.on_commit(lambda: notify_completed(session))

        return Response(AnswerSerializer(answer).data, status=201)