'use client'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

interface UserInfo { name: string; email: string; adminId?: string }
interface AdminPageAccess {
  dashboard: boolean; users: boolean; leads: boolean; permissions: boolean
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname   = usePathname()
  const router     = useRouter()
  const [open, setOpen]                 = useState(true)
  const [isMobile, setIsMobile]         = useState(false)
  const [theme, setTheme]               = useState<'dark'|'light'|'system'>('system')
  const [themeOpen, setThemeOpen]       = useState(false)
  const [profileOpen, setProfileOpen]   = useState(false)
  const [user, setUser]                 = useState<UserInfo|null>(null)
  const [adminPageAccess, setAdminPageAccess] = useState<AdminPageAccess|null>(null)
  const [showUrlGen, setShowUrlGen]     = useState(false)  // URL Generator nav item
  const themeRef   = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const initRef    = useRef(false)

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      if (!initRef.current) { setOpen(!mobile); initRef.current = true }
      else { if (mobile) setOpen(false); else setOpen(true) }
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    const saved = (localStorage.getItem('nancy-theme') as 'dark'|'light'|'system') || 'system'
    setTheme(saved)

    fetch('/api/auth/me').then(r => r.json()).then(d => {
      if (!d.user) { router.push('/login'); return }
      if (d.user.role && d.user.role !== 'user') { router.push('/login'); return }
      setUser(d.user)
      if (d.user.adminId) {
        fetch(`/api/admin/page-access?adminId=${d.user.adminId}`)
          .then(r => r.json())
          .then(data => {
            if (data.pageAccess) {
              setAdminPageAccess(data.pageAccess)
              if (data.pageAccess.dashboard === false && window.location.pathname === '/dashboard') {
                router.push('/dashboard/my-links')
              }
            }
          })
          .catch(() => {})
      }
    }).catch(() => router.push('/login'))

    // Poll /api/links every 3s to keep URL Generator nav in sync with admin toggle
    const pollLinks = async () => {
      try {
        const d = await fetch('/api/links').then(r => r.json())
        setShowUrlGen(d.urlGeneratorPageEnabled === true)
      } catch {}
    }
    pollLinks()
    const t = setInterval(pollLinks, 15000)
    return () => { window.removeEventListener('resize', checkMobile); clearInterval(t) }
  }, [router])

  useEffect(() => {
    const apply = (t: 'dark'|'light'|'system') => {
      if (t === 'system') document.documentElement.className = window.matchMedia('(prefers-color-scheme: dark)').matches ? '' : 'light'
      else document.documentElement.className = t === 'light' ? 'light' : ''
    }
    apply(theme); localStorage.setItem('nancy-theme', theme)
  }, [theme])

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (themeRef.current   && !themeRef.current.contains(e.target as Node))   setThemeOpen(false)
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const handleNavClick = () => { if (isMobile) setOpen(false) }
  const logout = async () => { await fetch('/api/auth/logout', { method: 'POST' }); router.push('/login') }

  const allNav = [
    { href: '/dashboard',                label: 'Dashboard',     icon: <GridIcon />,     pageAccessKey: 'dashboard' as const, always: false },
    { href: '/dashboard/my-links',       label: 'My Links',      icon: <LinkIcon />,     pageAccessKey: null,                  always: true  },
    { href: '/dashboard/url-generator',  label: 'URL Generator', icon: <GenIcon />,      pageAccessKey: null,                  always: false, urlGenOnly: true },
    { href: '/dashboard/click-details',  label: 'Click Details', icon: <ChartIcon />,    pageAccessKey: null,                  always: true  },
    { href: '/dashboard/card-details',   label: 'Card Details',  icon: <CardIcon />,     pageAccessKey: null,                  always: true  },
    { href: '/dashboard/rent-card',      label: 'Rent Card',     icon: <RentIcon />,     pageAccessKey: null,                  always: true  },
  ]

  const nav = allNav.filter(n => {
    if (n.urlGenOnly) return showUrlGen
    if (n.pageAccessKey && adminPageAccess) return adminPageAccess[n.pageAccessKey] !== false
    return true
  })

  const themeIcon    = theme === 'dark' ? <MoonIcon /> : theme === 'light' ? <SunIcon /> : <SystemIcon />
  const initials     = user?.name?.charAt(0).toUpperCase() || 'U'
  const sidebarClass = isMobile ? `sidebar${open ? ' sidebar-open' : ''}` : `sidebar${open ? '' : ' sidebar-closed'}`

  useEffect(() => {
    const w = isMobile ? 0 : open ? 220 : 56
    document.documentElement.style.setProperty('--sidebar-w', `${w}px`)
  }, [open, isMobile])

  return (
    <div className="layout-shell">
      <div className={`sidebar-overlay${isMobile && open ? ' visible' : ''}`} onClick={() => setOpen(false)} />
      <div className={sidebarClass}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">U</div>
          {/* Changed from "Nancy" to "User Panel" */}
          <span className="sidebar-logo-text">User Panel</span>
          {isMobile && (
            <button onClick={() => setOpen(false)} className="icon-btn sidebar-close-btn" style={{ marginLeft: 'auto', flexShrink: 0 }}>
              <XIcon />
            </button>
          )}
        </div>
        <p className="sidebar-section">MENU</p>
        <nav>
          {nav.map(n => (
            <Link key={n.href} href={n.href} style={{ textDecoration: 'none' }} onClick={handleNavClick}>
              <div className={`nav-link${pathname === n.href ? ' active' : ''}`} title={n.label}>
                {n.icon}<span>{n.label}</span>
              </div>
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom" style={{ marginTop: 'auto', padding: '10px 4px 0', borderTop: '1px solid var(--border)' }}>
          <p className="sidebar-footer-text" style={{ fontSize: '11px', color: 'var(--text2)', textAlign: 'center', paddingTop: '10px' }}>User Panel v2.0</p>
        </div>
      </div>

      <div className="layout-main">
        <div className="topbar">
          <button onClick={() => setOpen(p => !p)} className="icon-btn" style={{ flexShrink: 0 }}><MenuIcon /></button>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div ref={themeRef} style={{ position: 'relative' }}>
              <button onClick={() => { setThemeOpen(p => !p); setProfileOpen(false) }} className="pill-btn" title="Change theme">
                <span style={{ display: 'flex', alignItems: 'center', color: 'var(--text2)' }}>{themeIcon}</span>
                <ChevronSm open={themeOpen} />
              </button>
              {themeOpen && (
                <div className="drop-panel" style={{ minWidth: '160px' }}>
                  <p className="drop-label">Appearance</p>
                  {[{v:'light' as const,i:<SunIcon />,l:'Light'},{v:'dark' as const,i:<MoonIcon />,l:'Dark'},{v:'system' as const,i:<SystemIcon />,l:'System'}].map(o => (
                    <button key={o.v} onClick={() => { setTheme(o.v); setThemeOpen(false) }} className={`drop-item${theme === o.v ? ' drop-item-active' : ''}`}>
                      <span style={{ display: 'flex' }}>{o.i}</span>{o.l}{theme === o.v && <span className="active-dot" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div ref={profileRef} style={{ position: 'relative' }}>
              <button onClick={() => { setProfileOpen(p => !p); setThemeOpen(false) }} className="pill-btn pill-profile">
                <div className="avatar">{initials}</div>
                <span className="pill-name">{user?.name || 'User'}</span>
                <ChevronSm open={profileOpen} />
              </button>
              {profileOpen && (
                <div className="drop-panel" style={{ minWidth: '220px' }}>
                  <div style={{ padding: '8px 10px 10px' }}>
                    <p style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text)' }}>{user?.name}</p>
                    <p style={{ fontSize: '11px', color: 'var(--text2)', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.email}</p>
                  </div>
                  <div className="drop-divider" />
                  {nav.map(n => (
                    <button key={n.href} className="drop-item" onClick={() => { router.push(n.href); setProfileOpen(false) }}>
                      {n.icon}{n.label}
                    </button>
                  ))}
                  <div className="drop-divider" />
                  <button className="drop-item drop-item-danger" onClick={logout}><LogoutIcon />Logout</button>
                </div>
              )}
            </div>
          </div>
        </div>
        <main className="flex-1 overflow-auto p-[15px] sm:py-[20px] sm:px-[24px]" onClick={() => { setThemeOpen(false); setProfileOpen(false) }} >
          {children}
        </main>
      </div>
    </div>
  )
}

function ChevronSm({ open }: { open: boolean }) {
  return <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"
    style={{ color: 'var(--text2)', transition: 'transform .2s', transform: open ? 'rotate(180deg)' : 'none', flexShrink: 0 }}>
    <polyline points="6 9 12 15 18 9" />
  </svg>
}
function GridIcon()   { return <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg> }
function LinkIcon()   { return <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg> }
function GenIcon()    { return <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/><circle cx="18" cy="6" r="3" fill="currentColor" fillOpacity=".3"/></svg> }
function ChartIcon()  { return <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg> }
function CardIcon()   { return <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg> }
function RentIcon()   { return <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M20 12V22H4V12"/><path d="M22 7H2v5h20V7z"/><path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg> }
function MenuIcon()   { return <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg> }
function XIcon()      { return <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> }
function MoonIcon()   { return <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg> }
function SunIcon()    { return <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg> }
function SystemIcon() { return <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg> }
function LogoutIcon() { return <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg> }
