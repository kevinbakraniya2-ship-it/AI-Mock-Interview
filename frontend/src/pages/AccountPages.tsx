import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const api = 'http://127.0.0.1:8000/api/v1/'
const field = 'block mt-3 w-full rounded-lg border p-3'
const button = 'mt-4 rounded-lg bg-violet-600 px-4 py-3 text-white disabled:opacity-50'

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

    return <main className="mx-auto max-w-lg p-6">
        <h1 className="text-2xl font-bold">Create account</h1>
        <form onSubmit={register}>
            <input className={field} placeholder="Name" required value={name}
                onChange={e => setName(e.target.value)} />
            <input className={field} type="email" placeholder="Email" required value={email}
                onChange={e => setEmail(e.target.value)} />
            <input className={field} type="password" placeholder="Password" required value={password}
                onChange={e => setPassword(e.target.value)} />
            <button className={button} disabled={busy}>Create account</button>
        </form>
        <p role="status">{message}</p>
        <Link to="/login">Login</Link>
    </main>
}

type Resume = { id: number; original_name: string; status: string }

export function ResumePage() {
    const [file, setFile] = useState<File | null>(null)
    const [resumes, setResumes] = useState<Resume[]>([])
    const [message, setMessage] = useState('')
    const [busy, setBusy] = useState(false)
    const token = localStorage.getItem('access')

    useEffect(() => {
        if (!token) {
            setMessage('Login karo.')
            return
        }
        fetch(api + 'resumes/', {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then(async res => {
                if (!res.ok) throw new Error('Resume list load nahi hui. Dobara login karo.')
                setResumes(await res.json())
            })
            .catch(error => setMessage(error.message))
    }, [token])

    async function upload(e: React.FormEvent) {
        e.preventDefault()
        if (!file || !token) return
        if (!file.name.toLowerCase().endsWith('.pdf') || file.size > 5 * 1024 * 1024) {
            setMessage('PDF select karo, maximum 5 MB.')
            return
        }
        const form = new FormData()
        form.append('file', file)
        setBusy(true)
        setMessage('Resume upload aur AI analysis chal raha hai…')
        try {
            const res = await fetch(api + 'resumes/', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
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

    return <main className="mx-auto max-w-lg p-6">
        <h1 className="text-2xl font-bold">My resumes</h1>
        {!token && <Link to="/login">Login</Link>}
        <form onSubmit={upload}>
            <input className={field} type="file" accept=".pdf,application/pdf"
                onChange={e => setFile(e.target.files?.[0] || null)} />
            <button className={button} disabled={!file || !token || busy}>
                {busy ? 'Analyzing…' : 'Upload and analyze'}
            </button>
        </form>
        <p role="status">{message}</p>
        {resumes.map(r => <p key={r.id}>{r.original_name} · {r.status}</p>)}
        <Link to="/interview/setup">Set up interview</Link>
    </main>
}           