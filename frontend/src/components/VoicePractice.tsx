import { useEffect, useRef, useState } from 'react'

type Question = { id: number; order: number; prompt: string }
type Session = { id: number; questions: Question[] }
type Evaluation = {
    scores: {
        relevance: number
        technical_accuracy: number
        clarity: number
        overall: number
        strengths: string[]
        improvements: string[]
    }
    feedback: string
}

export default function VoicePractice() {
    const recorder = useRef<MediaRecorder | null>(null)
    const chunks = useRef<Blob[]>([])

    const [recording, setRecording] = useState(false)
    const [message, setMessage] = useState('')
    const [transcript, setTranscript] = useState('')
    const [sessions, setSessions] = useState<Session[]>([])
    const [sessionId, setSessionId] = useState('')
    const [questionIndex, setQuestionIndex] = useState(0)
    const [evaluation, setEvaluation] = useState<Evaluation | null>(null)

    const token = localStorage.getItem('access') || ''
    const selectedSession = sessions.find(s => String(s.id) === sessionId)
    const currentQuestion = selectedSession?.questions[questionIndex]

    useEffect(() => {
        fetch('http://127.0.0.1:8000/api/v1/interviews/', {
            headers: { Authorization: `Bearer ${localStorage.getItem('access') || ''}` },
        })
            .then(async response => {
                if (!response.ok) throw new Error('Login expired. Log in again.')
                const data: Session[] = await response.json()
                setSessions(data)
                const requested = new URLSearchParams(window.location.search).get('session')
                const chosen = data.find(s => String(s.id) === requested)
                    || [...data].sort((a, b) => b.id - a.id)[0]

                if (chosen) setSessionId(String(chosen.id))
                else setMessage('No interview found. Create one from Interview setup.')
            })
            .catch(error => setMessage(error.message))
    }, [])

    async function startRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                ? 'audio/webm;codecs=opus'
                : 'audio/webm'

            const media = new MediaRecorder(stream, { mimeType: mime })
            recorder.current = media
            chunks.current = []

            media.ondataavailable = event => {
                if (event.data.size) chunks.current.push(event.data)
            }

            media.onstop = async () => {
                stream.getTracks().forEach(track => track.stop())
                setMessage('Transcribing…')

                const form = new FormData()
                form.append('audio', new Blob(chunks.current, { type: mime }), 'answer.webm')

                try {
                    const response = await fetch('http://127.0.0.1:8000/api/v1/interviews/transcribe/', {
                        method: 'POST',
                        headers: { Authorization: `Bearer ${token}` },
                        body: form,
                    })
                    const data = await response.json()
                    if (!response.ok) throw new Error(data.detail || 'Transcription failed.')

                    setTranscript(data.text || '')
                    setEvaluation(null)
                    setMessage('Transcript aa gaya. Evaluate karne se pehle use correct kar sakte ho.')
                } catch (error) {
                    setMessage(error instanceof Error ? error.message : 'Transcription failed.')
                }
            }

            media.start()
            setRecording(true)
            setMessage('Recording…')
        } catch {
            setMessage('Microphone access allow karke dobara try karo.')
        }
    }

    async function evaluateAnswer() {
        if (!sessionId || !currentQuestion || !transcript.trim()) {
            setMessage('Pehle question select karo aur answer record karo.')
            return
        }

        setMessage('Answer evaluate ho raha hai…')
        try {
            const response = await fetch(
                `http://127.0.0.1:8000/api/v1/interviews/${sessionId}/answers/`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        question_id: currentQuestion.id,
                        transcript,
                    }),
                },
            )
            const data: Evaluation = await response.json()
            if (!response.ok) throw new Error('Evaluation failed. Login ya server check karo.')

            setEvaluation(data)
            setMessage('Answer evaluate aur save ho gaya.')
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Evaluation failed.')
        }
    }

    function nextQuestion() {
        setQuestionIndex(index => index + 1)
        setTranscript('')
        setEvaluation(null)
        setMessage('')
    }

    return <div className="mt-6 space-y-3">
        <h2 className="text-lg font-semibold">Answer recording</h2>

        <label className="block text-sm">Interview
            <select className="mt-1 w-full rounded border p-2" value={sessionId}
                onChange={event => {
                    setSessionId(event.target.value)
                    setQuestionIndex(0)
                    setTranscript('')
                    setEvaluation(null)
                }}>
                <option value="">Choose interview</option>
                {sessions.map(session =>
                    <option key={session.id} value={session.id}>Interview #{session.id}</option>)}
            </select>
        </label>

        {currentQuestion && <div className="rounded-lg border p-4">
            <p className="text-xs text-slate-500">
                Question {questionIndex + 1} of {selectedSession?.questions.length}
            </p>
            <p className="mt-2 font-medium">{currentQuestion.prompt}</p>
        </div>}

        {!recording
            ? <button onClick={startRecording} disabled={!currentQuestion}
                className="rounded-lg bg-violet-600 px-4 py-2 text-white disabled:opacity-50">
                Start recording
            </button>
            : <button onClick={() => {
                recorder.current?.stop()
                setRecording(false)
            }} className="rounded-lg bg-slate-700 px-4 py-2 text-white">
                Stop recording
            </button>}

        <p role="status" className="text-sm">{message}</p>

        {transcript && <>
            <label className="block text-sm">Transcript — correct words here if needed
                <textarea className="mt-1 w-full rounded-lg border bg-slate-50 p-3 text-sm"
                    rows={4} value={transcript}
                    onChange={event => setTranscript(event.target.value)} />
            </label>
            <button onClick={evaluateAnswer}
                className="rounded-lg bg-violet-600 px-4 py-2 text-white">
                Evaluate answer
            </button>
        </>}

        {evaluation && <div className="space-y-1 rounded-lg border p-4 text-sm">
            <p className="font-semibold">Scores</p>
            <p>Overall: {evaluation.scores.overall}/100</p>
            <p>Relevance: {evaluation.scores.relevance}/100</p>
            <p>Technical accuracy: {evaluation.scores.technical_accuracy}/100</p>
            <p>Clarity: {evaluation.scores.clarity}/100</p>
            <p>Strengths: {evaluation.scores.strengths.join(', ') || 'None listed'}</p>
            <p>Improvements: {evaluation.scores.improvements.join(', ') || 'None listed'}</p>
            <p>{evaluation.feedback}</p>

            {questionIndex < (selectedSession?.questions.length ?? 0) - 1 &&
                <button onClick={nextQuestion}
                    className="mt-3 rounded-lg bg-slate-700 px-4 py-2 text-white">
                    Next question
                </button>}
        </div>}
    </div>
}