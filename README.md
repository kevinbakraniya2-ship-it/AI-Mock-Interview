# AI Mock Interview & Confidence Analyzer (Prepwise)

A full-stack, local AI interview practice platform that generates resume-tailored mock interviews, transcribes spoken answers locally, tracks camera confidence indicators, and evaluates responses with structured feedback and PDF reports.

[![CI](https://github.com/kevinbakraniya2-ship-it/AI-Mock-Interview/actions/workflows/ci.yml/badge.svg)](https://github.com/kevinbakraniya2-ship-it/AI-Mock-Interview/actions)
![Python](https://img.shields.io/badge/Python-3.13-3776AB?style=flat-square&logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-REST_Framework-092E20?style=flat-square&logo=django)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB?style=flat-square&logo=react&logoColor=black)
![TailwindCSS](https://img.shields.io/badge/Tailwind-CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-Qwen3-000000?style=flat-square)

---

## Key Features

- **JWT Authentication & Auto-Refresh:** Student registration, login, `/auth/me/` user profile initials, and automatic JWT refresh token handling.
- **PDF Resume Upload & OCR Analysis:** Extracts text from uploaded PDF resumes (with OCR support) to ground interview questions in the candidate's real background.
- **Tailored AI Question Generation & Resume Flow:** Generates role-, difficulty-, and resume-specific interview questions via local **Ollama (Qwen 3)**, with per-user session numbering and pending interview resume support.
- **Multimodal Practice (Voice + Camera):**
  - **Voice Recording & Local STT:** Transcribes spoken answers locally using **Faster-Whisper** with Hinglish/technical-term prompt tuning.
  - **Camera Confidence Indicators:** Tracks visual presence/engagement signals in the browser using **MediaPipe**.
- **AI Answer Evaluation & Scoring:** Scores each answer across **relevance**, **technical accuracy**, **clarity**, and **overall** performance with strengths, improvements, and concise feedback.
- **Unified Prepwise UI, Notifications & PDF Reports:** Cohesive dashboard and workspace shell, interactive notification bell for pending/completed interviews, interview history, downloadable PDF reports, About & Help guide, and completion email notifications.

---

## System Overview

```mermaid
flowchart LR
    U[Candidate] --> F[React + TypeScript + Tailwind]
    F -->|MediaPipe| CAM[Camera Confidence Signals]
    F -->|JWT API Requests| B[Django REST Framework]
    B --> R[PDF Resume & OCR Parser]
    B --> STT[Faster-Whisper Local STT]
    B --> LLM[Ollama Qwen 3]
    LLM --> E[Question Gen & Answer Scoring]
    E --> DB[(PostgreSQL)]
    E --> PDF[PDF Report & Email Notification]
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, MediaPipe |
| **Backend** | Python 3.13, Django REST Framework, JWT Auth |
| **AI & Speech** | Ollama (Qwen 3), Faster-Whisper (Local STT) |
| **Database** | PostgreSQL |
| **CI/CD** | GitHub Actions (`ci.yml`) |

---

## Local Setup

### Prerequisites
- **Python 3.13+**, **Node.js 22+**, **PostgreSQL**, and **Ollama** running locally.

### 1. Backend (Django)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Configure `backend/.env` with your PostgreSQL credentials, `DJANGO_SECRET_KEY`, Ollama settings (`OLLAMA_URL`, `OLLAMA_MODEL`), and optional email provider settings, then run:
```powershell
python manage.py migrate
python manage.py runserver
```

### 2. Frontend (React + Vite)
```powershell
cd frontend
npm ci
npm run dev
```

> **Note:** Local AI question generation and evaluation require Ollama running locally, and completion emails require mail provider settings in `backend/.env`.

---

## Run Checks & Tests

**Backend tests:**
```powershell
cd backend
python manage.py test --settings=config.test_settings
```

**Frontend lint & production build:**
```powershell
cd frontend
npm run lint
npm run build
```

GitHub Actions automatically runs backend tests, ESLint, and the frontend production build on pushes and pull requests.

---

## Project Structure

```text
AI-Mock-Interview/
├── backend/
│   ├── accounts/       # Custom user model, JWT auth APIs, /auth/me/, and tests
│   ├── resumes/        # PDF resume upload, parsing/OCR, and tests
│   ├── interviews/     # Question gen, Whisper STT, AI scoring, PDF reports, emails
│   ├── config/         # Django settings, test_settings, and URL routing
│   └── manage.py
├── frontend/
│   ├── src/            # React pages, PrepwiseShell, NotificationBell, CameraPractice, VoicePractice
│   └── package.json
└── .github/workflows/
    └── ci.yml          # Automated backend tests + frontend lint & build
```

---

## Roadmap / Planned Improvements

- Centralized `VITE_API_URL` environment configuration across all frontend API calls
- Production security hardening (`DEBUG=False`, `SECURE_HSTS_SECONDS`, `SECURE_SSL_REDIRECT`, secure cookies, `.env`-driven `ALLOWED_HOSTS`)
- Prompt injection delimiters for resume text and user transcripts, plus structured error logging in `TranscribeAudioView`
- Offline-bundled MediaPipe WASM assets (removing CDN dependency)
- Docker Compose setup for one-command backend, frontend, and PostgreSQL startup

---

## Author

**Kevinkumar Bakraniya**
- GitHub: [@kevinbakraniya2-ship-it](https://github.com/kevinbakraniya2-ship-it)
- LinkedIn: [linkedin.com/in/kevin-bakraniya](https://www.linkedin.com/in/kevin-bakraniya/)
