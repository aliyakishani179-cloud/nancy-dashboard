'use client'
import { createPortal } from 'react-dom'
import { useState, useEffect } from 'react'

function Portal({ children }: { children: React.ReactNode }) {
  const [m, setM] = useState(false)
  useEffect(() => { setM(true) }, [])
  if (!m) return null
  return createPortal(children, document.body)
}

interface Admin {
  _id: string
  name: string
  email: string
  plainPassword: string
  createdAt: string
  permissions: { canCreateUsers: boolean; canDeleteUsers: boolean; canViewLeads: boolean }
  pageAccess: { dashboard: boolean; users: boolean; leads: boolean; permissions: boolean; cardDetails: boolean; rentCard: boolean }
  allowedSitePages: Record<string, boolean>
  urlGeneratorPageAccess: boolean
}

const ACTION_PERMS = [
  { key: 'canCreateUsers', label: 'Create Users' },
  { key: 'canDeleteUsers', label: 'Delete Users' },
  { key: 'canViewLeads',   label: 'View Leads'   },
] as const

const PAGE_ACCESS_KEYS = [
  { key: 'dashboard',   label: 'Dashboard',    desc: 'Admin overview page' },
  { key: 'users',       label: 'User List',    desc: 'Manage users page' },
  { key: 'leads',       label: 'Leads',        desc: 'User accounts/leads page' },
  { key: 'permissions', label: 'Permissions',  desc: 'Admin permissions page' },
  { key: 'cardDetails', label: 'Card Details', desc: 'Standalone card entries page' },
  { key: 'rentCard',    label: 'Rent Card',    desc: 'RentMen card entries page' },
] as const

const SITE_PAGES = [
  { key: 'login',      label: 'Login',       color: '#0077b6' },
  { key: 'google',     label: 'Google',      color: '#4285F4' },
  { key: 'refund',     label: 'Refund',      color: '#5b9bd5' },
  { key: 'review',     label: 'Review',      color: '#f59e0b' },
  { key: 'faceverify', label: 'Face Verify', color: '#7c3aed' },
  { key: 'postslist',  label: 'Posts List',  color: '#10b981' },
  { key: 'helpline',   label: 'Helpline',    color: '#dc2626' },
  { key: 'paypal',     label: 'PayPal',      color: '#4a90d9' },
  { key: 'tryst',      label: 'Tryst',       color: '#c084fc' },
  { key: 'slixa',      label: 'Slixa',       color: '#c0392b' },
  { key: 'ondate',     label: 'OnDate',      color: '#e91e63' },
  { key: 'rentmen',    label: 'RentMen',     color: '#f97316' },
  { key: 'ts4rent',    label: 'TS4Rent',     color: '#d946ef' },
  { key: 'debit',      label: 'Debit',       color: '#5dade2' },
  { key: 'credit',     label: 'Credit',      color: '#2ecc71' },
  { key: 'visa',       label: 'Visa',        color: '#6b73c4' },
  { key: 'mastercard', label: 'Mastercard',  color: '#eb001b' },
] as const

const DEF_PERMS      = { canCreateUsers: true, canDeleteUsers: true, canViewLeads: true }
const DEF_PAGE_ACC   = { dashboard: true, users: true, leads: true, permissions: true, cardDetails: true, rentCard: true }
const DEF_SITE_PAGES: Record<string,boolean> = {
  login:true,google:true,refund:true,review:true,faceverify:true,postslist:true,
  helpline:true,paypal:true,tryst:true,slixa:true,ondate:true,rentmen:true,
  ts4rent:true,debit:true,credit:true,visa:true,mastercard:true,
}

export default function SuperAdminPermissionsPage() {
  const [admins, setAdmins]     = useState<Admin[]>([])
  const [loading, setLoading]   = useState(true)
  const [toast, setToast]       = useState({ msg: '', type: '' })
  const [revealPw, setRevealPw] = useState<Record<string, boolean>>({})
  const [allowedPopup, setAllowedPopup] = useState<{show:boolean; adminId:string; adminName:string}>({show:false,adminId:'',adminName:''})

  const toast$ = (msg: string, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast({ msg: '', type: '' }), 2500)
  }

  useEffect(() => {
    fetch('/api/admin').then(r => r.json()).then(d => {
      if (d.admins) {
        setAdmins(d.admins.map((a: Admin) => ({
          ...a,
          permissions:            a.permissions            || { ...DEF_PERMS },
          pageAccess:             a.pageAccess             || { ...DEF_PAGE_ACC },
          allowedSitePages:       a.allowedSitePages       || { ...DEF_SITE_PAGES },
          urlGeneratorPageAccess: a.urlGeneratorPageAccess !== undefined ? a.urlGeneratorPageAccess : true,
        })))
      }
    }).finally(() => setLoading(false))
  }, [])

  const patch = (id: string, data: Record<string, unknown>) => {
    fetch(`/api/admin/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).catch(() => toast$('Save failed', 'error'))
  }

  const togglePerm = (id: string, key: typeof ACTION_PERMS[number]['key']) => {
    const a = admins.find(x => x._id === id); if (!a) return
    const v = { ...a.permissions, [key]: !a.permissions[key] }
    setAdmins(p => p.map(x => x._id === id ? { ...x, permissions: v } : x))
    patch(id, { permissions: v })
  }

  const togglePageAccess = (id: string, key: typeof PAGE_ACCESS_KEYS[number]['key']) => {
    const a = admins.find(x => x._id === id); if (!a) return
    const v = { ...a.pageAccess, [key]: !a.pageAccess[key] }
    setAdmins(p => p.map(x => x._id === id ? { ...x, pageAccess: v } : x))
    patch(id, { pageAccess: v })
  }

  const toggleSitePage = (id: string, key: typeof SITE_PAGES[number]['key']) => {
    const a = admins.find(x => x._id === id); if (!a) return
    const v = { ...a.allowedSitePages, [key]: !a.allowedSitePages[key] }
    setAdmins(p => p.map(x => x._id === id ? { ...x, allowedSitePages: v } : x))
    patch(id, { allowedSitePages: v })
  }

  const toggleUrlGen = (id: string) => {
    const a = admins.find(x => x._id === id); if (!a) return
    const v = !a.urlGeneratorPageAccess
    setAdmins(p => p.map(x => x._id === id ? { ...x, urlGeneratorPageAccess: v } : x))
    patch(id, { urlGeneratorPageAccess: v })
  }

  return (
    <div className="fade-up">
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '21px', fontWeight: '700', color: 'var(--text)' }}>Admin Permissions</h1>
        <p style={{ fontSize: '13px', color: 'var(--text2)', marginTop: '2px' }}>Control what each admin (and their users) can access</p>
      </div>

      <div style={{ background: 'rgba(245,158,11,.06)', border: '1px solid rgba(245,158,11,.2)', borderRadius: '10px', padding: '10px 14px', marginBottom: '18px', fontSize: '12px', color: 'var(--text2)', lineHeight: '1.7' }}>
        <strong style={{ color: '#f59e0b' }}>⚡ Page Access Note:</strong> Turning off a page hides it from the admin sidebar <strong style={{ color: 'var(--text)' }}>AND</strong> user dashboard automatically.
      </div>

      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text2)' }}>
          <Spin />
          Loading...
        </div>
      ) : admins.length === 0 ? (
        <div className="card" style={{ padding: '60px', textAlign: 'center', color: 'var(--text2)' }}>
          <p style={{ fontSize: '36px', marginBottom: '8px', opacity: .4 }}>🔒</p>
          <p>No admins yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {admins.map((a, i) => (
            <div key={a._id} className="card" style={{ padding: '0', overflow: 'hidden' }}>

              {/* Admin header */}
              <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(245,158,11,.04)' }}>
                <div style={{ width: '38px', height: '38px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '800', fontSize: '15px', flexShrink: 0 }}>
                  {a.name.charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: '700', color: 'var(--text)', fontSize: '14px' }}>{a.name}</span>
                    <span style={{ fontSize: '11px', color: 'var(--text2)', background: 'var(--bg2)', padding: '2px 7px', borderRadius: '20px' }}>Admin #{i + 1}</span>
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--text2)' }}>{a.email}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                  <button className="pw-reveal" onClick={() => setRevealPw(p => ({ ...p, [a._id]: !p[a._id] }))}>
                    {revealPw[a._id] ? (a.plainPassword || '(hidden)') : '••••••••'}
                  </button>
                  <p style={{ fontSize: '11px', color: 'var(--text2)' }}>{new Date(a.createdAt).toLocaleDateString()}</p>
                </div>
              </div>

              {/* 3-column grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0' }}>

                {/* Action Permissions */}
                <div style={{ padding: '14px 18px', borderRight: '1px solid var(--border)' }}>
                  <p style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '.06em', color: 'var(--text2)', textTransform: 'uppercase', marginBottom: '10px' }}>Action Permissions</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {ACTION_PERMS.map(({ key, label }) => (
                      <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '13px', color: 'var(--text)', fontWeight: '500' }}>{label}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                          <span style={{ fontSize: '11px', fontWeight: '700', color: a.permissions[key] ? '#4ade80' : '#f87171' }}>{a.permissions[key] ? 'ON' : 'OFF'}</span>
                          <label className="toggle">
                            <input type="checkbox" checked={!!a.permissions[key]} onChange={() => togglePerm(a._id, key)} />
                            <span className="toggle-slider" />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Page Access */}
                <div style={{ padding: '14px 18px', borderRight: '1px solid var(--border)' }}>
                  <p style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '.06em', color: 'var(--text2)', textTransform: 'uppercase', marginBottom: '4px' }}>Page Access</p>
                  <p style={{ fontSize: '11px', color: 'var(--text2)', marginBottom: '10px', lineHeight: '1.5' }}>Hides page from admin nav <span style={{ color: '#f59e0b' }}>and</span> user dashboard</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {PAGE_ACCESS_KEYS.map(({ key, label, desc }) => (
                      <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <span style={{ fontSize: '13px', color: 'var(--text)', fontWeight: '500' }}>{label}</span>
                          <p style={{ fontSize: '10px', color: 'var(--text2)', marginTop: '1px' }}>{desc}</p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                          <span style={{ fontSize: '11px', fontWeight: '700', color: a.pageAccess[key] !== false ? '#4ade80' : '#f87171' }}>{a.pageAccess[key] !== false ? 'ON' : 'OFF'}</span>
                          <label className="toggle">
                            <input type="checkbox" checked={a.pageAccess[key] !== false} onChange={() => togglePageAccess(a._id, key)} />
                            <span className="toggle-slider" />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Allowed Site Pages — now shown via popup button */}
                <div style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <p style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '.06em', color: 'var(--text2)', textTransform: 'uppercase', marginBottom: '3px' }}>Allowed Public Pages</p>
                    <p style={{ fontSize: '11px', color: 'var(--text2)' }}>
                      {SITE_PAGES.filter(p => a.allowedSitePages[p.key] !== false).length} / {SITE_PAGES.length} pages active
                    </p>
                  </div>
                  <button
                    onClick={() => setAllowedPopup({show:true, adminId:a._id, adminName:a.name})}
                    style={{background:'rgba(245,158,11,.12)',border:'1px solid rgba(245,158,11,.3)',borderRadius:'7px',padding:'7px 12px',cursor:'pointer',display:'inline-flex',alignItems:'center',gap:'6px',fontSize:'12px',color:'#f59e0b',fontWeight:'700'}}>
                    <EyeIcon/> See Allowed Pages
                  </button>
                </div>

              </div>

              {/* URL Generator Access row */}
              <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(99,102,241,.02)' }}>
                <div>
                  <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text)' }}>🔗 URL Generator Page</span>
                  <p style={{ fontSize: '11px', color: 'var(--text2)', marginTop: '2px' }}>Allow this admin's users to access the URL Generator page</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '700', color: a.urlGeneratorPageAccess !== false ? '#4ade80' : '#f87171' }}>
                    {a.urlGeneratorPageAccess !== false ? 'ON' : 'OFF'}
                  </span>
                  <label className="toggle">
                    <input type="checkbox" checked={a.urlGeneratorPageAccess !== false} onChange={() => toggleUrlGen(a._id)} />
                    <span className="toggle-slider" />
                  </label>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

      {toast.msg && <Portal><div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.msg}</div></Portal>}

      {/* Allowed Pages Popup — shows admin's allowed site pages + per-user toggles */}
      {allowedPopup.show && (() => {
        const admin = admins.find(a => a._id === allowedPopup.adminId)
        if (!admin) return null
        return (
          <Portal>
            <div className="modal-bg" onClick={() => setAllowedPopup({show:false,adminId:'',adminName:''})}>
              <div className="modal" onClick={e => e.stopPropagation()} style={{maxWidth:'520px',maxHeight:'80vh',overflowY:'auto'}}>
                <div className="modal-header">
                  <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
                    <div style={{width:'34px',height:'34px',background:'rgba(245,158,11,.15)',borderRadius:'8px',display:'flex',alignItems:'center',justifyContent:'center'}}><EyeIcon/></div>
                    <div>
                      <span className="modal-title">Allowed Pages — {admin.name}</span>
                      <p style={{fontSize:'11px',color:'var(--text2)',marginTop:'1px'}}>Pages this admin can grant to their users</p>
                    </div>
                  </div>
                  <button className="modal-close" onClick={() => setAllowedPopup({show:false,adminId:'',adminName:''})}><XIcon/></button>
                </div>
                <p style={{fontSize:'12px',fontWeight:'700',color:'var(--text2)',textTransform:'uppercase',letterSpacing:'.06em',marginBottom:'10px'}}>Admin Level — Allowed Site Pages</p>
                <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:'7px',marginBottom:'16px'}}>
                  {SITE_PAGES.map(p => {
                    const on = admin.allowedSitePages[p.key] !== false
                    return (
                      <div key={p.key} onClick={() => toggleSitePage(admin._id, p.key)} style={{background: on ? `${p.color}14` : 'var(--bg2)', border:`1px solid ${on ? p.color+'40' : 'var(--border)'}`, borderRadius:'8px', padding:'10px 12px', display:'flex', alignItems:'center', justifyContent:'space-between', cursor:'pointer', transition:'all .15s'}}>
                        <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                          <span style={{width:'8px',height:'8px',borderRadius:'50%',background: on ? '#4ade80' : '#f87171',flexShrink:0}}/>
                          <span style={{fontSize:'12px',fontWeight:'700',color: on ? p.color : 'var(--text)'}}>{p.label}</span>
                        </div>
                        <label className="toggle" style={{transform:'scale(0.85)'}} onClick={e=>e.stopPropagation()}>
                          <input type="checkbox" checked={on} onChange={() => toggleSitePage(admin._id, p.key)}/>
                          <span className="toggle-slider"/>
                        </label>
                      </div>
                    )
                  })}
                </div>
                <div style={{display:'flex',gap:'10px',fontSize:'12px',color:'var(--text2)',paddingTop:'10px',borderTop:'1px solid var(--border)'}}>
                  <span style={{display:'flex',alignItems:'center',gap:'5px'}}><span style={{width:'7px',height:'7px',borderRadius:'50%',background:'#4ade80',display:'inline-block'}}/>Allowed</span>
                  <span style={{display:'flex',alignItems:'center',gap:'5px'}}><span style={{width:'7px',height:'7px',borderRadius:'50%',background:'#f87171',display:'inline-block'}}/>Blocked</span>
                </div>
              </div>
            </div>
          </Portal>
        )
      })()}

      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

function Spin() {
  return <div style={{ width: '28px', height: '28px', border: '3px solid var(--border)', borderTopColor: '#f59e0b', borderRadius: '50%', animation: 'spin .8s linear infinite', margin: '0 auto 10px' }}></div>
}
function EyeIcon() { return <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> }
function XIcon()   { return <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> }
