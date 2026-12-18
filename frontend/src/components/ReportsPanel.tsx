import { useEffect, useState } from 'react'

type Report = {
    id: number
    role: string
    created_at: string
    question_count: number
    answered_count: number
    average_score: number | null
}

const api = 'http://127.0.0.1:8000/api/v1/interviews/reports/'

export default function ReportsPanel({ summaryOnly = false }: {
    summaryOnly?: boolean
}) {
    const [reports, setReports] = useState<Report[]>([])
    const [message, setMessage] = useState('Loading reports…')
    const token = localStorage.getItem('access')

    useEffect(() => {
        if (!token) {
            setMessage('Login karo, phir reports kholo.')
            return
        }

        fetch(api, { headers: { Authorization: `Bearer ${token}` } })
            .then(async response => {
                if (!response.ok) throw new Error(
                    response.status === 401 ? 'Login dobara karo.' : 'Reports load nahi hui.'
                )
                const data: Report[] = await response.json()
                setReports(data)
                setMessage(data.length ? '' : 'Abhi koi interview nahi hai.')
            })
            .catch(error => setMessage(error.message))
    }, [token])

    async function download(id: number) {
        try {
            setMessage('PDF prepare ho rahi hai…')
            const response = await fetch(`${api}${id}/pdf/`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            if (!response.ok) throw new Error('PDF download fail hua.')

            const url = URL.createObjectURL(await response.blob())
            const link = document.createElement('a')
            link.href = url
            link.download = `interview-${id}.pdf`
            link.click()
            setTimeout(() => URL.revokeObjectURL(url), 1000)
            setMessage('')
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Download failed.')
        }
    }

    const scored = reports.filter(r => r.average_score !== null)
    const average = scored.length
        ? (scored.reduce((sum, r) => sum + (r.average_score ?? 0), 0) / scored.length).toFixed(1)
        : '—'

    return <div className="mt-4 space-y-4">
        <p role="status">{message}</p>
        <div className="rounded-xl border bg-white p-4">
            <p>Interviews: {reports.length}</p>
            <p>Average session score: {average}</p>
        </div>

        {!summaryOnly && reports.map(report =>
            <article key={report.id} className="rounded-xl border bg-white p-4">
                <h3 className="font-semibold">{report.role} · #{report.id}</h3>
                <p>{new Date(report.created_at).toLocaleDateString()}</p>
                <p>Answered {report.answered_count}/{report.question_count}</p>
                <p>Score {report.average_score ?? 'Pending'}</p>
                <button onClick={() => download(report.id)}
                    className="mt-3 rounded-lg bg-violet-600 px-4 py-2 text-white">
                    Download PDF
                </button>
            </article>
        )}
    </div>
}