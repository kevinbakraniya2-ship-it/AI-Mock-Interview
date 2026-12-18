import requests
from rest_framework import generics, status
from rest_framework.exceptions import APIException
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import Resume
from .serializers import ResumeSerializer
from .services import analyze_resume, extract_text


class ResumeListCreateView(generics.ListCreateAPIView):
    serializer_class = ResumeSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Resume.objects.filter(user=self.request.user).order_by("-created_at")

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        name = serializer.validated_data["file"].name
        resume = serializer.save(user=request.user, original_name=name)

        try:
            resume.extracted_text = extract_text(resume.file.path)
            resume.analysis = analyze_resume(resume.extracted_text)
            resume.status = "complete"
            resume.save()
        except ValueError as exc:
            resume.status = "failed"
            resume.save()
            return Response({"detail": str(exc)}, status=422)
        except (requests.RequestException, RuntimeError):
            resume.status = "failed"
            resume.save()
            raise APIException("Processing failed. Check that Ollama is running.")

        return Response(self.get_serializer(resume).data, status=status.HTTP_201_CREATED)