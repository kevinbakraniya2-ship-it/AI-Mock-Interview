import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PrepwiseShell from '../components/PrepwiseShell'
import { authFetch } from '../lib/authFetch'

const api = 'http://127.0.0.1:8000/api/v1/'
const field = 'mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm'
const button = 'mt-4 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50'

export function RegisterPage() {
    const navigate = useNavigate()
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [message, setMessage] = useState('')
    const [busy, setBusy] = useState(false)

    async function register(e: React.FormEvent) {
        e.preventDefault()
        setBusy(true)
        try {
            const res = await fetch(api + 'auth/register/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ first_name: name, email, password }),
            })
            const data = await res.json()
            if (!res.ok) throw new Error(Object.values(data).flat().join(' '))
            navigate('/login')
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Registration failed.')
        } finally {
            setBusy(false)
        }
    }

    return <PrepwiseShell title="Create account" subtitle="Set up your Prepwise account to start practicing.">
        <form onSubmit={register} className="max-w-md space-y-3">
            <input className={field} placeholder="Name" required value={name}
                onChange={e => setName(e.target.value)} />
            <input className={field} type="email" placeholder="Email" required value={email}
                onChange={e => setEmail(e.target.value)} />
            <input className={field} type="password" placeholder="Password" required value={password}
                onChange={e => setPassword(e.target.value)} />
            <button className={button} disabled={busy}>Create account</button>
        </form>
        <p role="status" className="mt-3 text-sm text-slate-600">{message}</p>
        <p className="mt-4 text-sm text-slate-500">
            Already have an account? <Link to="/login" className="font-medium text-violet-700 hover:underline">Login</Link>
        </p>
    </PrepwiseShell>
}

type Resume = { id: number; original_name: string; status: string }

export function ResumePage() {
    const token = localStorage.getItem('access')
    const [file, setFile] = useState<File | null>(null)
    const [resumes, setResumes] = useState<Resume[]>([])
    const [message, setMessage] = useState(token ? '' : 'Please log in to manage your resumes.')
    const [busy, setBusy] = useState(false)

    useEffect(() => {
        if (!token) return
        authFetch(api + 'resumes/')
            .then(async res => {
                if (!res.ok) throw new Error('Could not load resumes. Please log in again.')
                setResumes(await res.json())
            })
            .catch(error => setMessage(error.message))
    }, [token])

    async function upload(e: React.FormEvent) {
        e.preventDefault()
        if (!file || !token) return
        if (!file.name.toLowerCase().endsWith('.pdf') || file.size > 5 * 1024 * 1024) {
            setMessage('Please select a PDF file (max 5 MB).')
            return
        }
        const form = new FormData()
        form.append('file', file)
        setBusy(true)
        setMessage('Uploading resume and running AI analysis…')
        try {
            const res = await authFetch(api + 'resumes/', {
                method: 'POST',
                body: form,
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.detail || JSON.stringify(data))
            setResumes(previous => [data, ...previous])
            setMessage('Resume analysis complete.')
            setFile(null)
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Upload failed.')
        } finally {
            setBusy(false)
        }
    }

    return <PrepwiseShell title="My resumes" subtitle="Upload a PDF resume for AI-tailored interview questions.">
        {!token && <Link to="/login" className="text-sm font-medium text-violet-700 hover:underline">Login</Link>}
        <form onSubmit={upload} className="max-w-md space-y-3">
            <input className={field} type="file" accept=".pdf,application/pdf"
                onChange={e => setFile(e.target.files?.[0] || null)} />
            <button className={button} disabled={!file || !token || busy}>
                {busy ? 'Analyzing…' : 'Upload and analyze'}
            </button>
        </form>
        <p role="status" className="mt-3 text-sm text-slate-600">{message}</p>
        <div className="mt-4 space-y-2">
            {resumes.map(r => (
                <div key={r.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5 text-sm">
                    <span className="font-medium text-slate-800">{r.original_name}</span>
                    <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">{r.status}</span>
                </div>
            ))}
        </div>
        <Link to="/interview/setup" className="mt-5 inline-block text-sm font-medium text-violet-700 hover:underline">
            Set up interview →
        </Link>
    </PrepwiseShell>
}           