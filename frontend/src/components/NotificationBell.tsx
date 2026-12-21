import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authFetch } from '../lib/authFetch'

type Notice = { id: string; title: string; detail: string; path: string; pending: boolean }

export default function NotificationBell({ icon }: { icon: React.ReactNode }) {
    const navigate = useNavigate()
    const [open, setOpen] = useState(false)
    const [items, setItems] = useState<Notice[]>([])
    const [unread, setUnread] = useState(false)

    useEffect(() => {
        if (!localStorage.getItem('access')) return
        authFetch('http://127.0.0.1:8000/api/v1/interviews/reports/')
            .then(r => r.ok ? r.json() : [])
            .then((list: { id: number; role: string; answered_count: number; question_count: number; average_score: number | null }[]) => {
                const ordered = [...list].sort((a, b) => a.id - b.id)
                const mapped = ordered.map((s, idx) => {
                    const isPending = s.answered_count < s.question_count
                    return {
                        id: `${s.id}-${s.answered_count}`,
                        pending: isPending,
                        title: isPending
                            ? `Pending: Interview #${idx + 1} · ${s.role}`
                            : `Completed: Interview #${idx + 1} · ${s.role}`,
                        detail: isPending
                            ? `${s.question_count - s.answered_count} question(s) remaining`
                            : `Score: ${s.average_score ?? 'Pending'}/100`,
                        path: isPending ? `/interview/room?session=${s.id}` : '/reports',
                    }
                }).reverse().slice(0, 6)
                setItems(mapped)
                const sig = mapped.map(m => m.id).join(',')
                setUnread(Boolean(sig) && localStorage.getItem('prepwise_notif_seen') !== sig)
            })
            .catch(() => {})
    }, [])

    function toggle() {
        const next = !open
        setOpen(next)
        if (next && items.length) {
            localStorage.setItem('prepwise_notif_seen', items.map(m => m.id).join(','))
            setUnread(false)
        }
    }

    return (
        <div className="relative">
            <button type="button" className="icon-button" onClick={toggle} aria-label="Notifications">
                {icon}
                {unread && <i />}
            </button>
            {open && (
                <div className="absolute right-0 top-10 z-30 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2 text-xs font-semibold text-slate-700">
                        <span>Notifications</span>
                        <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
                    </div>
                    {!items.length ? (
                        <p className="py-3 text-center text-xs text-slate-500">
                            {localStorage.getItem('access') ? 'No notifications yet.' : 'Log in to view your interview updates.'}
                        </p>
                    ) : (
                        <div className="max-h-72 space-y-1.5 overflow-y-auto">
                            {items.map(item => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => { setOpen(false); navigate(item.path) }}
                                    className="block w-full rounded-lg px-2.5 py-2 text-left text-xs hover:bg-violet-50/70"
                                >
                                    <div className="flex items-center gap-1.5 font-medium text-slate-800">
                                        <span className={`h-2 w-2 rounded-full ${item.pending ? 'bg-amber-400' : 'bg-emerald-500'}`} />
                                        <span className="truncate">{item.title}</span>
                                    </div>
                                    <p className="mt-0.5 pl-3.5 text-slate-500">{item.detail}</p>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
