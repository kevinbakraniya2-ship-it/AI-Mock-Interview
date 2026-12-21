import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../App.css'
import NotificationBell from '../components/NotificationBell'
import { authFetch, fetchMe, getDisplayName, getInitials, type UserProfile } from '../lib/authFetch'


type IconName = 'grid' | 'spark' | 'file' | 'chart' | 'clock' | 'settings' | 'bell' | 'search' | 'arrow' | 'upload' | 'play' | 'briefcase' | 'check' | 'close'

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1.1 2.1L22 17l-1.9.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-5 5" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4L7.9 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z" transform="translate(-1 -1)" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
    upload: <><path d="M12 16V4m-4 4 4-4 4 4" /><path d="M20 16.5v3A1.5 1.5 0 0 1 18.5 21h-13A1.5 1.5 0 0 1 4 19.5v-3" /></>,
    play: <path d="m9 6 10 6-10 6V6Z" />,
    briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

const navigation: { label: string; icon: IconName }[] = [
  { label: 'Overview', icon: 'grid' }, { label: 'Practice interview', icon: 'spark' },
  { label: 'My resumes', icon: 'file' }, { label: 'Performance', icon: 'chart' },
  { label: 'Interview history', icon: 'clock' },
]

function App() {
  const navigate = useNavigate()
  const isLoggedIn = Boolean(localStorage.getItem('access'))

  function goProtected(path: string) {
    navigate(localStorage.getItem('access') ? path : '/login')
  }

  function handleAuth() {
    if (isLoggedIn) {
      localStorage.removeItem('access')
      localStorage.removeItem('refresh')
      navigate('/login')
    } else {
      navigate('/login')
    }
  }
  const [active, setActive] = useState('Overview')
  const [user, setUser] = useState<UserProfile | null>(null)
  const [stats, setStats] = useState<{
    interviews: number
    latestRole: string
    avgScore: string | null
    resumes: number
    latestResume: string
  }>({ interviews: 0, latestRole: '', avgScore: null, resumes: 0, latestResume: '' })

  useEffect(() => {
    if (!localStorage.getItem('access')) return
    fetchMe().then(setUser)
    Promise.all([
      authFetch('http://127.0.0.1:8000/api/v1/interviews/reports/').then(r => r.ok ? r.json() : []),
      authFetch('http://127.0.0.1:8000/api/v1/resumes/').then(r => r.ok ? r.json() : []),
    ]).then(([reports, resumes]) => {
      const scored = reports.filter((r: { average_score: number | null }) => r.average_score !== null)
      const avg = scored.length
        ? (scored.reduce((s: number, r: { average_score: number }) => s + r.average_score, 0) / scored.length).toFixed(1)
        : null
      setStats({
        interviews: reports.length,
        latestRole: reports[0]?.role || '',
        avgScore: avg,
        resumes: resumes.length,
        latestResume: resumes[0]?.original_name || '',
      })
    }).catch(() => {})
  }, [])
  const routes: Record<string, string> = {
    'Overview': '/',
    'Practice interview': '/interview/setup',
    'My resumes': '/resumes',
    'Performance': '/reports',
    'Interview history': '/history',
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#home" onClick={() => setActive('Overview')} aria-label="Prepwise home">
          <span className="brand-mark"><Icon name="spark" size={20} /></span><span>prepwise<span className="brand-dot">.</span></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map((item) => <button key={item.label} className={`nav-link ${active === item.label ? 'selected' : ''}`} onClick={() => item.label === 'Overview' ? setActive('Overview') : goProtected(routes[item.label])}><Icon name={item.icon} /><span>{item.label}</span>{item.label === 'Practice interview' && <span className="nav-plus">+</span>}</button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon">?</div><strong>Need a hand?</strong><p>Explore how Prepwise works and how to get started.</p><button onClick={() => navigate('/about')}>About &amp; Help <Icon name="arrow" size={14} /></button></div>
          <div className="profile-row" onClick={handleAuth} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') handleAuth() }}><div className="avatar">{isLoggedIn ? getInitials(user) : 'IN'}</div><div className="profile-copy"><strong>{isLoggedIn ? getDisplayName(user) : 'Guest'}</strong><span>{isLoggedIn ? 'Logout' : 'Login'}</span></div><button className="more-button" type="button" aria-label="Account action">→</button></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>{active}</strong></div><div className="top-actions"><button className="search-button" onClick={() => goProtected('/history')} aria-label="Search"><Icon name="search" size={17} /><span>History</span><kbd>⌘ K</kbd></button><NotificationBell icon={<Icon name="bell" size={19} />} /><button className="avatar top-avatar" onClick={handleAuth} title={isLoggedIn ? `${getDisplayName(user)} (Logout)` : 'Login'}>{isLoggedIn ? getInitials(user) : 'IN'}</button></div></header>

        <div className="page-content">
          <section className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> YOUR INTERVIEW WORKSPACE</div><h1>{active === 'Overview' ? <>Ready to take the <span>next step?</span></> : active}</h1><p className="welcome-sub">Build interview skills one thoughtful practice at a time.</p></div></section>

          <section className="hero-card"><div className="hero-copy"><div className="hero-tag"><Icon name="spark" size={14} /> A LITTLE PRACTICE GOES A LONG WAY</div><h2>Show up as your<br />best professional self.</h2><p>Practice real interview questions, get thoughtful feedback, and feel more prepared for the opportunities ahead.</p><button className="hero-button" onClick={() => goProtected('/interview/setup')}>Set up an interview <Icon name="arrow" size={16} /></button><div className="hero-note"><span className="note-check"><Icon name="check" size={12} /></span> Private practice, at your own pace</div></div>
            <div className="hero-visual" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="visual-spark spark-a">✳</div><div className="visual-spark spark-b">✦</div><div className="visual-spark spark-c">✧</div><div className="visual-card"><div className="visual-top"><span className="visual-dot" /><span>YOUR NEXT OPPORTUNITY</span><span>↗</span></div><div className="visual-role"><div className="role-icon"><Icon name="briefcase" size={21} /></div><div><strong>Frontend Developer</strong><span>Interview practice</span></div></div><div className="visual-progress"><div><span>READY WHEN YOU ARE</span><b>01 <i>/ 05</i></b></div><div className="progress-track"><span /></div></div><div className="visual-bottom"><span>Thoughtful practice</span><span className="bottom-stars">✦ ✦ ✦</span></div></div><div className="floating-pill"><span>✦</span> One question at a time</div></div>
          </section>

          <section className="section-heading"><div><h3>Your progress</h3><p>A snapshot of your interview practice</p></div><button className="text-button" onClick={() => goProtected('/reports')}>View insights <Icon name="arrow" size={15} /></button></section>
          <section className="stats-grid" aria-label="Practice overview">
            <article className="stat-card" onClick={() => goProtected('/history')} style={{ cursor: 'pointer' }}><div className="stat-top"><span className="stat-icon lilac"><Icon name="spark" size={17} /></span><span className="stat-caption">PRACTICE</span></div><div className="stat-value">{isLoggedIn && stats.interviews ? `${stats.interviews} interviews` : 'Get started'}</div><div className="stat-foot">{isLoggedIn && stats.latestRole ? `Latest: ${stats.latestRole}` : 'Your first session is one click away'}</div><div className="stat-decoration deco-lilac" /></article>
            <article className="stat-card" onClick={() => goProtected('/reports')} style={{ cursor: 'pointer' }}><div className="stat-top"><span className="stat-icon mint"><Icon name="chart" size={17} /></span><span className="stat-caption">GROWTH</span></div><div className="stat-value">{isLoggedIn && stats.avgScore ? `${stats.avgScore}/100 avg` : 'Track your progress'}</div><div className="stat-foot">{isLoggedIn && stats.avgScore ? 'Average across scored interviews' : 'Your insights build with each practice'}</div><div className="stat-decoration deco-mint" /></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-icon peach"><Icon name="file" size={17} /></span><span className="stat-caption">YOUR PROFILE</span></div><div className="stat-value">{isLoggedIn && stats.resumes ? `${stats.resumes} resumes` : 'Add your resume'}</div><div className="stat-foot">{isLoggedIn && stats.latestResume ? stats.latestResume : 'Get questions tailored to your experience'}</div><button className="mini-link" onClick={() => goProtected('/resumes')}>Upload resume <Icon name="arrow" size={13} /></button></article>
          </section>

          <section className="bottom-grid"><article className="next-card"><div className="next-icon"><Icon name="spark" size={19} /></div><div className="next-copy"><span className="eyebrow">YOUR NEXT STEP</span><h3>Make practice your superpower.</h3><p>Choose a role and start with a guided practice session made for you.</p><button onClick={() => goProtected('/interview/setup')}>Choose a role <Icon name="arrow" size={14} /></button></div><div className="next-decoration">✳</div></article><article className="tip-card"><div className="tip-heading"><span className="tip-bulb">✧</span><span className="eyebrow">A QUICK TIP</span></div><h3>Take a moment to think.</h3><p>A short pause before answering can help you organize your thoughts. There's no need to rush.</p><div className="tip-footer"><span>INTERVIEW WISDOM</span><span>✦ &nbsp; 01</span></div></article></section>
          <footer className="page-footer"><span>Made for your next opportunity.</span><span>Practice at your pace <b>✦</b></span></footer>
        </div>
      </main>
    </div>
  )
}

export default App