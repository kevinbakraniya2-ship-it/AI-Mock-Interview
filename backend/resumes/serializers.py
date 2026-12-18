from rest_framework import serializers
from .models import Resume


class ResumeSerializer(serializers.ModelSerializer):
    file = serializers.FileField(write_only=True)

    class Meta:
        model = Resume
        fields = ("id", "file", "original_name", "analysis", "status", "created_at")
        read_only_fields = ("id", "original_name", "analysis", "status", "created_at")

    def validate_file(self, file):
        if not file.name.lower().endswith(".pdf") or file.size > 5 * 1024 * 1024:
            raise serializers.ValidationError("PDF only; maximum size is 5 MB.")
        if file.read(5) != b"%PDF-":
            raise serializers.ValidationError("Invalid PDF file.")
        file.seek(0)
        return file