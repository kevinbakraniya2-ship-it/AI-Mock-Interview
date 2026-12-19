import json
import requests
from django.conf import settings
from functools import lru_cache
from faster_whisper import WhisperModel


def generate_questions(resume, role, difficulty, count):
    prompt = (
        f"Create exactly {count} interview questions for role: {role}. "
        f"Difficulty: {difficulty}. Base them only on this resume. "
        "Avoid duplicates and personal/protected-trait questions. "
        'Return JSON only: {"questions":[{"prompt":"...","topic":"..."}]}. '
        f"Resume analysis: {json.dumps(resume.analysis)}\n"
        f"Resume text: {resume.extracted_text[:8000]}"
        "Ask simple, common entry-level interview questions. "
        "Focus on fundamentals, projects, and basic problem-solving. "
        "Avoid obscure library details and advanced system-design questions. "
        "Use the resume to personalize questions, not to test every listed tool. "
    )
    response = requests.post(
        f"{settings.OLLAMA_URL}/api/generate",
        json={
            "model": settings.OLLAMA_MODEL,
            "prompt": prompt,
            "format": "json",
            "stream": False,
            "think": False,
        },
        timeout=120,
    )
    response.raise_for_status()
    data = json.loads(response.json()["response"])
    questions = data.get("questions", [])
    if len(questions) != count or any(
        not isinstance(q.get("prompt"), str) or not isinstance(q.get("topic"), str)
        for q in questions
    ):
        raise ValueError("Model returned an invalid question set.")
    return questions

@lru_cache(maxsize=1)
def get_whisper_model():
    return WhisperModel("base", device="cpu", compute_type="int8")


def transcribe_audio(audio_path):
    segments, info = get_whisper_model().transcribe(
        audio_path,
        language="en",
        vad_filter=True,
        condition_on_previous_text=False,
        initial_prompt=(
            "Technical software engineering interview in English and Hinglish "
            "about Docker Compose, Django, React, REST APIs, Python, and databases."
        ),
    )
    text = " ".join(segment.text.strip() for segment in segments).strip()
    return {"text": text, "language": info.language}

def evaluate_answer(question, transcript):
    prompt = f"""
Evaluate this interview answer fairly. Do not infer personality or confidence.
Note: The answer comes from speech-to-text and may contain minor transcription errors or Hinglish phrasing; evaluate the underlying technical intent.
Question: {question.prompt}
Topic: {question.topic}
Answer: {transcript}

Return JSON only:
{{"relevance": 0, "technical_accuracy": 0, "clarity": 0,
"strengths": ["..."], "improvements": ["..."], "feedback": "..."}}
Scores must be whole numbers from 0 to 100. Always include at least one strength (if any relevant attempt was made), at least one improvement, and a concise feedback summary. Judge only the answer.
"""
    response = requests.post(
        f"{settings.OLLAMA_URL}/api/generate",
        json={
            "model": settings.OLLAMA_MODEL,
            "prompt": prompt,
            "format": "json",
            "stream": False,
            "think": False,
        },
        timeout=120,
    )
    response.raise_for_status()
    result = json.loads(response.json()["response"])

    keys = ("relevance", "technical_accuracy", "clarity")
    if any(not isinstance(result.get(k), int) or not 0 <= result[k] <= 100 for k in keys):
        raise ValueError("AI returned invalid scores.")

    result["overall"] = round(
        result["relevance"] * 0.4
        + result["technical_accuracy"] * 0.4
        + result["clarity"] * 0.2
    )
    return result   