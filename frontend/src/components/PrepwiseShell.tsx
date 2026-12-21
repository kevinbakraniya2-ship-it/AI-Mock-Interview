import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import '../App.css'
import NotificationBell from './NotificationBell'
import VerzelLogo from './VerzelLogo'
import { fetchMe, getDisplayName, getInitials, type UserProfile } from '../lib/authFetch'

type NavItem = { label: string; path: string; protected?: boolean; plus?: boolean }

const navItems: NavItem[] = [
    { label: 'Overview', path: '/' },
    { label: 'Practice interview', path: '/interview/setup', protected: true, plus: true },
    { label: 'My resumes', path: '/resumes', protected: true },
    { label: 'Performance', path: '/reports', protected: true },
    { label: 'Interview history', path: '/history', protected: true },
]

export default function PrepwiseShell({
    title,
    subtitle,
    children,
}: {
    title: string
    subtitle?: string
    children: React.ReactNode
}) {
    const navigate = useNavigate()
    const { pathname } = useLocation()
    const isLoggedIn = Boolean(localStorage.getItem('access'))
    const [user, setUser] = useState<UserProfile | null>(null)

    useEffect(() => {
        fetchMe().then(setUser)
    }, [pathname])

    function go(path: string, isProtected?: boolean) {
        if (isProtected && !localStorage.getItem('access')) {
            navigate('/login')
            return
        }
        navigate(path)
    }

    function handleAuth() {
        if (isLoggedIn) {
            localStorage.removeItem('access')
            localStorage.removeItem('refresh')
        }
        navigate('/login')
    }

    return (
        <div className="app-shell">
            <aside className="sidebar">
                <a className="brand" href="/" onClick={(e) => { e.preventDefault(); navigate('/') }}>
                    <VerzelLogo />
                    <span>Verzel<span className="brand-dot">.</span></span>
                </a>
                <div className="workspace-label">WORKSPACE</div>
                <nav className="side-nav" aria-label="Main navigation">
                    {navItems.map((item) => (
                        <button
                            key={item.path}
                            type="button"
                            className={`nav-link ${pathname === item.path ? 'selected' : ''}`}
                            onClick={() => go(item.path, item.protected)}
                        >
                            <span>{item.label}</span>
                            {item.plus && <span className="nav-plus">+</span>}
                        </button>
                    ))}
                </nav>
                <div className="sidebar-bottom">
                    <div className="help-card">
                        <div className="help-icon">?</div>
                        <strong>Need a hand?</strong>
                        <p>Explore tips to get the most out of your practice.</p>
                        <button type="button" onClick={() => navigate('/about')}>
                            About &amp; Help ↗
                        </button>
                    </div>
                    <div
                        className="profile-row"
                        onClick={handleAuth}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleAuth() }}
                    >
                        <div className="avatar">{isLoggedIn ? getInitials(user) : 'IN'}</div>
                        <div className="profile-copy">
                            <strong>{isLoggedIn ? getDisplayName(user) : 'Guest'}</strong>
                            <span>{isLoggedIn ? 'Logout' : 'Login'}</span>
                        </div>
                        <span className="more-button" aria-hidden="true">→</span>
                    </div>
                </div>
            </aside>

            <main className="main-area">
                <header className="topbar">
                    <div className="breadcrumb">
                        Workspace <span>/</span> <strong>{title}</strong>
                    </div>
                    <div className="top-actions">
                        <button type="button" className="search-button" onClick={() => go('/history', true)}>
                            <span>History</span>
                            <kbd>⌘ K</kbd>
                        </button>
                        <NotificationBell icon={<span>🔔</span>} />
                        <button
                            type="button"
                            className="avatar top-avatar"
                            onClick={handleAuth}
                            title={isLoggedIn ? `${getDisplayName(user)} (Logout)` : 'Login'}
                        >
                            {isLoggedIn ? getInitials(user) : 'IN'}
                        </button>
                    </div>
                </header>

                <div className="page-content">
                    <section className="rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm">
                        <div className="mb-5 border-b border-slate-100 pb-4">
                            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
                            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
                        </div>
                        {children}
                    </section>
                </div>
            </main>
        </div>
    )
}
