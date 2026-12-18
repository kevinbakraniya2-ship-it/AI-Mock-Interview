from io import BytesIO
from xml.sax.saxutils import escape

from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer

from .models import InterviewSession


def report_data(session):
    questions = []
    scores = []

    for question in session.questions.select_related("answer"):
        answer = getattr(question, "answer", None)
        overall = answer.scores.get("overall") if answer else None

        if isinstance(overall, (int, float)):
            scores.append(overall)

        questions.append({
            "prompt": question.prompt,
            "transcript": answer.transcript if answer else "",
            "feedback": answer.feedback if answer else "",
            "overall": overall,
        })

    return {
        "id": session.id,
        "role": session.role,
        "created_at": session.created_at,
        "question_count": len(questions),
        "answered_count": sum(bool(q["transcript"]) for q in questions),
        "average_score": round(sum(scores) / len(scores), 1) if scores else None,
        "questions": questions,
    }


class ReportListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        sessions = InterviewSession.objects.filter(
            user=request.user
        ).order_by("-created_at")
        return Response([report_data(session) for session in sessions])


class ReportPdfView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, session_id):
        session = get_object_or_404(
            InterviewSession, id=session_id, user=request.user
        )
        report = report_data(session)
        buffer = BytesIO()
        styles = getSampleStyleSheet()

        def paragraph(value, style="Normal"):
            return Paragraph(
                escape(str(value)).replace("\n", "<br/>"),
                styles[style],
            )

        average = report["average_score"]
        story = [
            paragraph("Prepwise Interview Report", "Title"),
            paragraph(f"Role: {report['role']}"),
            paragraph(f"Date: {session.created_at:%Y-%m-%d}"),
            paragraph(f"Answered: {report['answered_count']}/{report['question_count']}"),
            paragraph(f"Average score: {average if average is not None else 'Pending'}"),
            Spacer(1, 16),
        ]

        for number, question in enumerate(report["questions"], 1):
            story.extend([
                paragraph(f"Question {number}", "Heading2"),
                paragraph(question["prompt"]),
                paragraph(f"Answer: {question['transcript'] or 'Pending'}"),
                paragraph(f"Score: {question['overall'] if question['overall'] is not None else 'Pending'}"),
                paragraph(f"Feedback: {question['feedback'] or 'Pending'}"),
                Spacer(1, 12),
            ])

        SimpleDocTemplate(buffer, pagesize=A4).build(story)
        buffer.seek(0)
        return FileResponse(
            buffer, as_attachment=True,
            filename=f"interview-{session.id}.pdf",
        )