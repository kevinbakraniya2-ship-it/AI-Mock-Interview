from unittest.mock import patch
from django.contrib.auth import get_user_model
from django.core import mail
from django.test import TestCase
from rest_framework.test import APIClient

from resumes.models import Resume
from .models import InterviewSession, InterviewQuestion


class InterviewFlowTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email="student@example.com", password="test-password"
        )
        self.resume = Resume.objects.create(
            user=self.user,
            file="test.pdf",
            original_name="test.pdf",
            status="complete",
        )
        self.session = InterviewSession.objects.create(
            user=self.user,
            resume=self.resume,
            role="Backend Developer",
            difficulty="beginner",
        )
        self.question = InterviewQuestion.objects.create(
            session=self.session,
            order=1,
            prompt="What is Django?",
            topic="Django",
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    @patch("interviews.views.evaluate_answer")
    def test_completion_email(self, evaluate):
        evaluate.return_value = {
            "relevance": 80,
            "technical_accuracy": 80,
            "clarity": 80,
            "overall": 80,
            "feedback": "Good answer.",
            "strengths": ["Relevant"],
            "improvements": [],
        }
        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.post(
                f"/api/v1/interviews/{self.session.id}/answers/",
                {
                    "question_id": self.question.id,
                    "transcript": "Django is a Python web framework.",
                },
                format="json",
            )

        self.assertEqual(response.status_code, 201)
        self.session.refresh_from_db()
        self.assertEqual(self.session.status, "completed")
        self.assertEqual(len(mail.outbox), 1)

    def test_report_pdf(self):
        response = self.client.get(
            f"/api/v1/interviews/reports/{self.session.id}/pdf/"
        )
        self.assertEqual(response.status_code, 200)
        self.assertTrue(b"".join(response.streaming_content).startswith(b"%PDF"))

    def test_report_list(self):
        response = self.client.get("/api/v1/interviews/reports/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[0]["question_count"], 1)