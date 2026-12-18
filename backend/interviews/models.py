from django.conf import settings
from django.db import models
from resumes.models import Resume


class InterviewSession(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    resume = models.ForeignKey(Resume, on_delete=models.PROTECT, related_name="interviews")
    role = models.CharField(max_length=100)
    difficulty = models.CharField(max_length=20)
    status = models.CharField(max_length=20, default="ready")
    created_at = models.DateTimeField(auto_now_add=True)


class InterviewQuestion(models.Model):
    session = models.ForeignKey(InterviewSession, on_delete=models.CASCADE, related_name="questions")
    order = models.PositiveSmallIntegerField()
    prompt = models.TextField()
    topic = models.CharField(max_length=100)

    class Meta:
        ordering = ["order"]
        constraints = [
            models.UniqueConstraint(fields=["session", "order"], name="unique_interview_question_order")
        ]

class InterviewAnswer(models.Model):
    question = models.OneToOneField(
        InterviewQuestion, on_delete=models.CASCADE, related_name="answer"
    )
    transcript = models.TextField()
    scores = models.JSONField(default=dict)
    feedback = models.TextField()
    created_at = models.DateTimeField(auto_now=True)