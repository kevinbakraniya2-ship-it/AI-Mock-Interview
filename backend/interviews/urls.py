from django.urls import path
from .views import (
    InterviewSessionListCreateView,
    TranscribeAudioView,
    EvaluateAnswerView,
)
from .reports import ReportListView, ReportPdfView

urlpatterns = [
    path("", InterviewSessionListCreateView.as_view()),
    path("transcribe/", TranscribeAudioView.as_view()),
    path("reports/", ReportListView.as_view()),
    path("reports/<int:session_id>/pdf/", ReportPdfView.as_view()),
    path("<int:session_id>/answers/", EvaluateAnswerView.as_view()),
]