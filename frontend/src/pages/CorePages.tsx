import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CameraPractice from '../components/CameraPractice'
import VoicePractice from '../components/VoicePractice'
import ReportsPanel from '../components/ReportsPanel'
import { authFetch } from '../lib/authFetch'

function Frame({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <main className="min-h-screen bg-slate-50 p-6 text-slate-800">
            <nav className="mx-auto mb-8 flex max-w-3xl flex-wrap gap-4 text-sm text-violet-700">
                <Link to="/">Dashboard</Link><Link to="/login">Login</Link>
                <Link to="/register">Register</Link><Link to="/resumes">Resume</Link>
                <Link to="/interview/setup">Interview</Link><Link to="/history">History</Link>
                <Link to="/reports">Report</Link>
            </nav>
            <section className="mx-auto max-w-3xl rounded-2xl border bg-white p-7 shadow-sm">
                <h1 className="mb-2 text-2xl font-bold">{title}</h1>
                {children}
            </section>
        </main>
    )
}

const field = 'mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm'

export function LoginPage() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [message, setMessage] = useState('')
    const navigate = useNavigate()

    async function login(e: React.FormEvent) {
        e.preventDefault()
        setMessage('Logging in…')
        try {
            const response = await fetch('http://127.0.0.1:8000/api/v1/auth/login/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            })
            const data = await response.json()
            if (!response.ok) throw new Error(data.detail || 'Login failed')
            localStorage.setItem('access', data.access)
            if (data.refresh) localStorage.setItem('refresh', data.refresh)
            navigate('/interview/setup')
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Login failed')
        }
    }

    return <Frame title="Login">
        <form onSubmit={login}>
            <label className="text-sm">Email
                <input className={field} type="email" required value={email}
                    onChange={e => setEmail(e.target.value)} />
            </label>
            <label className="mt-4 block text-sm">Password
                <input className={field} type="password" required value={password}
                    onChange={e => setPassword(e.target.value)} />
            </label>
            <button className="mt-5 rounded-lg bg-violet-600 px-4 py-3 text-sm text-white">
                Login
            </button>
            <p role="status" className="mt-3 text-sm">{message}</p>
        </form>
    </Frame>
}

export function RegisterPage() {
    return <Frame title="Create account">
        <label className="text-sm">Name<input className={field} /></label>
        <label className="mt-4 block text-sm">Email<input className={field} type="email" /></label>
        <label className="mt-4 block text-sm">Password<input className={field} type="password" /></label>
        <button className="mt-5 rounded-lg bg-violet-600 px-4 py-3 text-sm text-white" disabled>Create account (backend not connected)</button>
    </Frame>
}

export function ResumePage() {
    const [message, setMessage] = useState('Choose a PDF to check it on this device.')
    return <Frame title="Resume">
        <p className="mb-4 text-sm text-slate-500">PDF only, maximum 5 MB. Upload will connect to Django later.</p>
        <input type="file" accept=".pdf,application/pdf" onChange={(e) => {
            const f = e.target.files?.[0]
            if (!f) return
            setMessage(f.type === 'application/pdf' && f.size <= 5 * 1024 * 1024 ? `Selected: ${f.name}` : 'Choose a PDF smaller than 5 MB.')
        }} />
        <p className="mt-3 text-sm">{message}</p>
    </Frame>
}

export function InterviewSetupPage() {
    const navigate = useNavigate()
    const [resumes, setResumes] = useState<{ id: number; original_name: string }[]>([])
    const [resumeId, setResumeId] = useState('')
    const [role, setRole] = useState('Frontend Developer')
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState(() =>
        localStorage.getItem('access')
            ? 'Loading your resumes…'
            : 'Login required. Please log in again.'
    )

    useEffect(() => {
        const token = localStorage.getItem('access')
        if (!token) return
        authFetch('http://127.0.0.1:8000/api/v1/resumes/')
            .then(async response => {
                const data = await response.json()
                if (!response.ok) throw new Error(response.status === 401
                    ? 'Login expired. Log in again, then open Interview setup.'
                    : data.detail || 'Could not load resumes.')
                setResumes(data)
                if (data.length) {
                    setResumeId(String(data[0].id))
                    setMessage('')
                } else {
                    setMessage('No completed resume found. Upload and analyze a resume first.')
                }
            })
            .catch(error => setMessage(error.message))
    }, [])

    async function start(e: React.FormEvent) {
        e.preventDefault()
        const token = localStorage.getItem('access')
        if (!token) {
            setMessage('Login expired. Log in again.')
            return
        }
        setLoading(true)
        setMessage('Generating questions with Qwen… This can take a little while.')
        try {
            const response = await authFetch('http://127.0.0.1:8000/api/v1/interviews/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    resume_id: Number(resumeId),
                    role,
                    difficulty: 'beginner',
                    question_count: 5,
                }),
            })
            const data = await response.json()
            if (!response.ok) throw new Error(data.detail || 'Interview creation failed.')
            setMessage(`Created ${data.questions.length} questions. Opening interview…`)
            navigate(`/interview/room?session=${data.id}`)
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Interview creation failed.')
        } finally {
            setLoading(false)
        }
    }

    return <Frame title="Set up interview">
        <form onSubmit={start}>
            <label className="block text-sm">Completed resume
                <select className={field} value={resumeId}
                    onChange={e => setResumeId(e.target.value)} required>
                    <option value="">Choose resume</option>
                    {resumes.map(resume =>
                        <option key={resume.id} value={resume.id}>{resume.original_name}</option>)}
                </select>
            </label>
            <label className="mt-4 block text-sm">Job role
                <select className={field} value={role} onChange={e => setRole(e.target.value)}>
                    <option>Frontend Developer</option>
                    <option>Backend Developer</option>
                    <option>Data Analyst</option>
                </select>
            </label>
            <button disabled={loading || !resumeId}
                className="mt-4 rounded-lg bg-violet-600 px-4 py-3 text-sm text-white disabled:opacity-50">
                {loading ? 'Generating questions…' : 'Generate interview'}
            </button>
            <p role="status" className="mt-3 text-sm">{message}</p>
        </form>
    </Frame>
}

export function InterviewRoomPage() {
    return <Frame title="Interview room">
        <p className="text-sm text-slate-600">
            Camera indicators describe visible behavior only.
        </p>
        <CameraPractice />
        <VoicePractice />
    </Frame>
}

export function HistoryPage() {
    return <Frame title="Interview history"><ReportsPanel /></Frame>
}

export function ReportsPage() {
    return <Frame title="Performance dashboard"><ReportsPanel /></Frame>
}
