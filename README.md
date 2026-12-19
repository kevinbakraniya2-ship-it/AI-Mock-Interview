# AI Mock Interview & Confidence Analyzer

Prepwise is a local AI interview practice platform.

## Technology
React, TypeScript, Tailwind CSS, Django REST Framework, PostgreSQL, Ollama Qwen3, MediaPipe, and Faster-Whisper.

## Implemented Features
- Student login and registration API (JWT auth)
- PDF resume upload, analysis, and OCR
- AI-generated interview questions tailored to resume, role, and difficulty
- Camera indicators (MediaPipe)
- Voice recording and local Whisper transcription
- AI answer evaluation and scoring (relevance, technical accuracy, clarity, overall)
- Interview history and PDF reports
- Completion email notifications

## Local Setup

### Backend (Django)
1. Open the `backend` folder and create/activate a Python virtual environment:
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```
2. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
3. Configure `backend/.env` for PostgreSQL, Ollama (`OLLAMA_URL`, `OLLAMA_MODEL`), and optional mail provider settings.
4. Run database migrations:
   ```powershell
   python manage.py migrate
   ```
5. Start the Django server:
   ```powershell
   python manage.py runserver
   ```

### Frontend (React + Vite)
1. Open the `frontend` folder:
   ```powershell
   cd frontend
   ```
2. Install packages:
   ```powershell
   npm ci
   ```
3. Start the Vite dev server:
   ```powershell
   npm run dev
   ```

> **Note:** Email delivery requires a configured mail provider in `backend/.env`, and AI question generation/evaluation requires Ollama running locally.

## Pending Features / Improvements
- Automatic JWT `refresh` token handling in the frontend (currently access tokens expire after the default SimpleJWT lifetime)
- Hinglish / Indian-accent friendly Whisper tuning (`initial_prompt`, `condition_on_previous_text=False`, optional `small` model)
- Speech-to-text error tolerance in the answer evaluation prompt
- Complete Docker Compose setup for one-command backend, frontend, and PostgreSQL startup
