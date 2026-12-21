from rest_framework import serializers
from .models import InterviewAnswer, InterviewQuestion, InterviewSession


class StartInterviewSerializer(serializers.Serializer):
    resume_id = serializers.IntegerField()
    role = serializers.CharField(max_length=100)
    difficulty = serializers.ChoiceField(
        choices=["beginner", "intermediate", "advanced"],
        default="intermediate",
    )
    question_count = serializers.IntegerField(min_value=3, max_value=10, default=5)


class QuestionSerializer(serializers.ModelSerializer):
    answered = serializers.SerializerMethodField()

    class Meta:
        model = InterviewQuestion
        fields = ("id", "order", "prompt", "topic", "answered")

    def get_answered(self, obj):
        return hasattr(obj, "answer")


class SessionSerializer(serializers.ModelSerializer):
    questions = QuestionSerializer(many=True, read_only=True)
    resume_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = InterviewSession
        fields = ("id", "resume_id", "role", "difficulty", "status", "created_at", "questions")


class AnswerSerializer(serializers.ModelSerializer):
    question_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = InterviewAnswer
        fields = ("question_id", "transcript", "scores", "feedback", "created_at")