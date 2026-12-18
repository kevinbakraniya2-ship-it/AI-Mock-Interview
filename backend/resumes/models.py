from django.conf import settings
from django.db import models


class Resume(models.Model):
    STATUS = [
        ("processing", "Processing"),
        ("complete", "Complete"),
        ("failed", "Failed"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    file = models.FileField(upload_to="private-resumes/%Y/%m/")
    original_name = models.CharField(max_length=255)
    extracted_text = models.TextField(blank=True)
    analysis = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=20, choices=STATUS, default="processing")
    created_at = models.DateTimeField(auto_now_add=True)