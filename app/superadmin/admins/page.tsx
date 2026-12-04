'use client'
import React from 'react'
import { createPortal } from 'react-dom'
import { useState, useEffect, useRef } from 'react'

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
  pageAccess: { dashboard: boolean; users: boolean; leads: boolean; permissions: boolean }
  allowedSitePages: Record<string, boolean>
  urlGeneratorPageAccess: boolean
}

const SITE_PAGE_KEYS = [
  { key: 'login',      label: 'Login',       color: '#0077b6' },
  { key: 'google',     label: 'Google',      color: '#4285F4' },
  { key: 'refund',     label: 'Refund',      color: '#1e3a5f' },
  { key: 'review',     label: 'Review',      color: '#f59e0b' },
  { key: 'faceverify', label: 'Face Verify', color: '#7c3aed' },
  { key: 'postslist',  label: 'Posts List',  color: '#10b981' },
  { key: 'helpline',   label: 'Helpline',    color: '#dc2626' },
  { key: 'paypal',     label: 'PayPal',      color: '#003087' },
  { key: 'tryst',      label: 'Tryst',       color: '#c084fc' },
  { key: 'slixa',      label: 'Slixa',       color: '#c0392b' },
  { key: 'ondate',     label: 'OnDate',      color: '#e91e63' },
  { key: 'rentmen',    label: 'RentMen',     color: '#f97316' },
  { key: 'ts4rent',    label: 'TS4Rent',     color: '#d946ef' },
  { key: 'debit',      label: 'Debit',       color: '#1a5276' },
  { key: 'credit',     label: 'Credit',      color: '#145a32' },
  { key: 'visa',       label: 'Visa',        color: '#1a1f71' },
  { key: 'mastercard', label: 'Mastercard',  color: '#eb001b' },
] as const

const DEFAULT_SITE_PAGES: Record<string,boolean> = {
  login:true,google:true,refund:true,review:true,faceverify:true,postslist:true,
  helpline:true,paypal:true,tryst:true,slixa:true,ondate:true,rentmen:true,
  ts4rent:true,debit:true,credit:true,visa:true,mastercard:true,
}

export default function SuperAdminAdminsPage() {
  const [admins, setAdmins]   = useState<Admin[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm]       = useState({ name: '', email: '', password: '' })
  const [formSitePages, setFormSitePages] = useState({ ...DEFAULT_SITE_PAGES })
  const [formUrlGenAccess, setFormUrlGenAccess] = useState(true)
  const [adding, setAdding]   = useState(false)
  const [toast, setToast]     = useState({ msg: '', type: '' })
  const [deleteConfirm, setDeleteConfirm] = useState<{ show: boolean; id: string; name: string }>({ show: false, id: '', name: '' })
  const [viewAllowedAdmin, setViewAllowedAdmin] = useState<Admin|null>(null)
  const [copyTip, setCopyTip] = useState<string | null>(null)
  const [revealPw, setRevealPw] = useState<Record<string, boolean>>({})
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  const copy = (val: string, key: string) => {
    if (!val) return
    navigator.clipboard.writeText(val)
    setCopyTip(key)
    if (timers.current[key]) clearTimeout(timers.current[key])
    timers.current[key] = setTimeout(() => setCopyTip(null), 1600)
  }

  const load = async () => {
    try {
      const r = await fetch('/api/admin')
      const d = await r.json()
      if (d.admins) setAdmins(d.admins.map((a: Admin) => ({
        ...a,
        pageAccess:             a.pageAccess             || { dashboard: true, users: true, leads: true, permissions: true },
        allowedSitePages:       a.allowedSitePages       || { ...DEFAULT_SITE_PAGES },
        urlGeneratorPageAccess: a.urlGeneratorPageAccess !== undefined ? a.urlGeneratorPageAccess : true,
      })))
    } catch (e) { console.error(e) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const toast$ = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast({ msg: '', type: '' }), 2800) }

  const del = async (id: string) => {
    await fetch(`/api/admin/${id}`, { method: 'DELETE' })
    setAdmins(p => p.filter(a => a._id !== id))
    setDeleteConfirm({ show: false, id: '', name: '' })
    toast$('Admin deleted')
  }

  const addAdmin = async () => {
    if (!form.name || !form.email || !form.password) { toast$('All fields required', 'error'); return }
    setAdding(true)
    const r = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        allowedSitePages:       formSitePages,
        urlGeneratorPageAccess: formUrlGenAccess,
        permissions: { canCreateUsers: true, canDeleteUsers: true, canViewLeads: true },
        pageAccess:  { dashboard: true, users: true, leads: true, permissions: true },
      })
    })
    const d = await r.json()
    if (d.success) {
      await load()
      setShowAdd(false)
      setForm({ name: '', email: '', password: '' })
      setFormSitePages({ ...DEFAULT_SITE_PAGES })
      setFormUrlGenAccess(true)
      toast$('Admin created!')
    } else toast$(d.error || 'Error', 'error')
    setAdding(false)
  }

  const CT = ({ k }: { k: string }) => copyTip === k
    ? <span style={{ position: 'absolute', bottom: 'calc(100%+5px)', left: '50%', transform: 'translateX(-50%)', background: '#22c55e', color: 'white', fontSize: '10px', fontWeight: '700', padding: '3px 8px', borderRadius: '5px', whiteSpace: 'nowrap', zIndex: 9 }}>✓ Copied!</span>
    : null

  return (
    <div className="fade-up">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '21px', fontWeight: '700', color: 'var(--text)' }}>Admins</h1>
          <p style={{ fontSize: '13px', color: 'var(--text2)', marginTop: '2px' }}>{admins.length} total admins</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn btn-primary" style={{ gap: '6px' }}>
          <PlusIcon /> Add Admin
        </button>
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '36px', height: '36px', background: 'rgba(245,158,11,.15)', borderRadius: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f59e0b' }}>
            <ShieldIcon />
          </div>
          <div>
            <h2 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text)' }}>Admin List</h2>
            <p style={{ fontSize: '12px', color: 'var(--text2)' }}>Shows which public pages each admin can grant to users</p>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text2)' }}>
            <div style={{ width: '28px', height: '28px', border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin .8s linear infinite', margin: '0 auto 10px' }}></div>
            Loading...
          </div>
        ) : admins.length === 0 ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text2)' }}>
            <p style={{ fontSize: '36px', marginBottom: '8px', opacity: .4 }}>🛡️</p>
            <p>No admins yet. Add your first admin.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>#</th><th>NAME</th><th>EMAIL</th><th>PASSWORD</th>
                  <th>ALLOWED SITE PAGES</th><th>URL GEN</th><th>CREATED</th><th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((a, i) => (
                  <tr key={a._id}>
                    <td style={{ color: 'var(--text2)' }}>{i + 1}</td>
                    <td>
                      <span onClick={() => copy(a.name, a._id + '-nm')} style={{ position: 'relative', display: 'inline-block', cursor: 'pointer', fontWeight: '600' }}>
                        <CT k={a._id + '-nm'} />{a.name}
                      </span>
                    </td>
                    <td>
                      <span onClick={() => copy(a.email, a._id + '-em')} style={{ position: 'relative', display: 'inline-block', cursor: 'pointer', color: 'var(--text2)' }}>
                        <CT k={a._id + '-em'} />{a.email}
                      </span>
                    </td>
                    <td>
                      <button className="pw-reveal" style={{ position: 'relative' }} onClick={() => { setRevealPw(p => ({ ...p, [a._id]: !p[a._id] })); if (a.plainPassword) copy(a.plainPassword, a._id + '-pw') }}>
                        <CT k={a._id + '-pw'} />
                        {revealPw[a._id] ? (a.plainPassword || '(hidden)') : '••••••••'}
                      </button>
                    </td>
                    <td>
                      <button
                        onClick={() => setViewAllowedAdmin(a)}
                        style={{background:'var(--accentBg)',border:'1px solid rgba(99,102,241,.25)',borderRadius:'7px',padding:'5px 10px',cursor:'pointer',display:'inline-flex',alignItems:'center',gap:'5px',fontSize:'12px',color:'var(--accent)',fontWeight:'600',whiteSpace:'nowrap'}}>
                        <EyeIcon/> View ({SITE_PAGE_KEYS.filter(p => a.allowedSitePages?.[p.key] !== false).length}/{SITE_PAGE_KEYS.length})
                      </button>
                    </td>
                    <td>
                      <span style={{ fontSize: '11px', fontWeight: '700', color: a.urlGeneratorPageAccess !== false ? '#4ade80' : '#f87171' }}>
                        {a.urlGeneratorPageAccess !== false ? 'ON' : 'OFF'}
                      </span>
                    </td>
                    <td style={{ fontSize: '12px', color: 'var(--text2)' }}>{new Date(a.createdAt).toLocaleDateString()}</td>
                    <td>
                      <button onClick={() => setDeleteConfirm({ show: true, id: a._id, name: a.name })} className="btn btn-delete btn-sm" style={{ gap: '4px' }}>
                        <TrashIcon /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Admin Modal */}
      {showAdd && (
        <Portal>
          <div className="modal-bg" onClick={() => setShowAdd(false)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
              <div className="modal-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', background: 'rgba(245,158,11,.15)', borderRadius: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f59e0b' }}>
                    <ShieldIcon />
                  </div>
                  <span className="modal-title">Add New Admin</span>
                </div>
                <button className="modal-close" onClick={() => setShowAdd(false)}><XIcon /></button>
              </div>

              {(['name', 'email', 'password'] as const).map(f => (
                <div key={f} style={{ marginBottom: '14px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text2)', textTransform: 'capitalize', display: 'block', marginBottom: '6px' }}>{f}</label>
                  <input
                    className="inp"
                    type={f === 'password' ? 'password' : f === 'email' ? 'email' : 'text'}
                    value={form[f]}
                    onChange={e => setForm(p => ({ ...p, [f]: e.target.value }))}
                    placeholder={`Enter ${f}`}
                    onKeyDown={e => e.key === 'Enter' && addAdmin()}
                  />
                </div>
              ))}

              {/* Allowed Site Pages */}
              <div style={{ marginBottom: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '.06em', display: 'block', marginBottom: '4px' }}>
                  Allowed Public Pages
                </label>
                <p style={{ fontSize: '11px', color: 'var(--text2)', marginBottom: '10px' }}>
                  Select which landing pages this admin can grant to their users.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                  {SITE_PAGE_KEYS.map(({ key, label, color }) => (
                    <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '9px 11px', background: formSitePages[key] ? `${color}12` : 'var(--bg2)', borderRadius: '9px', cursor: 'pointer', border: `1.5px solid ${formSitePages[key] ? `${color}50` : 'var(--border)'}`, transition: 'all .15s' }}>
                      <input type="checkbox" checked={formSitePages[key]} onChange={() => setFormSitePages(p => ({ ...p, [key]: !p[key] }))} style={{ accentColor: color, width: '14px', height: '14px', flexShrink: 0 }} />
                      <span style={{ fontSize: '13px', fontWeight: '600', color: formSitePages[key] ? color : 'var(--text2)' }}>{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* URL Generator Access */}
              <div style={{ marginTop: '14px', padding: '12px 14px', background: 'var(--bg2)', borderRadius: '10px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text)' }}>🔗 URL Generator Page</span>
                  <p style={{ fontSize: '11px', color: 'var(--text2)', marginTop: '2px' }}>Allow this admin's users to use URL Generator</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '700', color: formUrlGenAccess ? '#4ade80' : '#f87171' }}>{formUrlGenAccess ? 'ON' : 'OFF'}</span>
                  <label className="toggle">
                    <input type="checkbox" checked={formUrlGenAccess} onChange={() => setFormUrlGenAccess(p => !p)} />
                    <span className="toggle-slider" />
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button onClick={() => setShowAdd(false)} className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
                <button onClick={addAdmin} disabled={adding} className="btn btn-primary" style={{ flex: 1, justifyContent: 'center', gap: '6px' }}>
                  {adding ? <><SpinnerIcon />Adding...</> : <><PlusIcon />Add Admin</>}
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* Delete Confirm */}
      {deleteConfirm.show && (
        <Portal>
          <div className="modal-bg" onClick={() => setDeleteConfirm({ show: false, id: '', name: '' })}>
            <div className="confirm-dialog" onClick={e => e.stopPropagation()}>
              <div className="confirm-icon" style={{ background: 'rgba(239,68,68,.15)' }}><TrashIcon2 /></div>
              <h3 style={{ fontSize: '17px', fontWeight: '700', color: 'var(--text)', marginBottom: '8px' }}>Delete Admin?</h3>
              <p style={{ fontSize: '13px', color: 'var(--text2)', marginBottom: '22px' }}>
                Are you sure you want to delete <strong style={{ color: 'var(--text)' }}>{deleteConfirm.name}</strong>? This cannot be undone.
              </p>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setDeleteConfirm({ show: false, id: '', name: '' })}>Cancel</button>
                <button className="btn btn-delete" style={{ flex: 1, justifyContent: 'center', background: '#ef4444', color: 'white', border: 'none', gap: '5px' }} onClick={() => del(deleteConfirm.id)}>
                  <TrashIcon /> Delete
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {toast.msg && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.msg}</div>}

      {/* View Allowed Pages popup — read-only list */}
      {viewAllowedAdmin && (
        <Portal>
          <div className="modal-bg" onClick={() => setViewAllowedAdmin(null)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{maxWidth:'500px'}}>
              <div className="modal-header">
                <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
                  <div style={{width:'36px',height:'36px',background:'rgba(245,158,11,.15)',borderRadius:'9px',display:'flex',alignItems:'center',justifyContent:'center',color:'#f59e0b'}}><EyeIcon/></div>
                  <div>
                    <span className="modal-title">Allowed Pages — {viewAllowedAdmin.name}</span>
                    <p style={{fontSize:'11px',color:'var(--text2)',marginTop:'1px'}}>{viewAllowedAdmin.email}</p>
                  </div>
                </div>
                <button className="modal-close" onClick={() => setViewAllowedAdmin(null)}><XIcon /></button>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'7px'}}>
                {SITE_PAGE_KEYS.map(p => {
                  const on = viewAllowedAdmin.allowedSitePages?.[p.key] !== false
                  return (
                    <div key={p.key} style={{background: on ? `${p.color}14` : 'var(--bg2)', border:`1px solid ${on ? p.color+'40' : 'var(--border)'}`, borderRadius:'8px', padding:'8px 10px', display:'flex', alignItems:'center', gap:'7px', opacity: on ? 1 : 0.4}}>
                      <span style={{width:'7px',height:'7px',borderRadius:'50%',background: on ? '#4ade80' : '#f87171',flexShrink:0}}/>
                      <span style={{fontSize:'12px',fontWeight:'600',color: on ? p.color : 'var(--text2)'}}>{p.label}</span>
                    </div>
                  )
                })}
              </div>
              <div style={{marginTop:'14px',display:'flex',gap:'12px',fontSize:'12px',color:'var(--text2)',borderTop:'1px solid var(--border)',paddingTop:'12px'}}>
                <span style={{display:'flex',alignItems:'center',gap:'5px'}}><span style={{width:'7px',height:'7px',borderRadius:'50%',background:'#4ade80',display:'inline-block'}}/>Allowed</span>
                <span style={{display:'flex',alignItems:'center',gap:'5px'}}><span style={{width:'7px',height:'7px',borderRadius:'50%',background:'#f87171',display:'inline-block'}}/>Blocked</span>
              </div>
              <div style={{marginTop:'14px'}}>
                <button onClick={() => setViewAllowedAdmin(null)} className="btn btn-ghost" style={{width:'100%',justifyContent:'center'}}>Close</button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

function PlusIcon()    { return <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> }
function TrashIcon()   { return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg> }
function TrashIcon2()  { return <svg width="28" height="28" fill="none" stroke="#f87171" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg> }
function ShieldIcon()  { return <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> }
function EyeIcon()     { return <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> }
function XIcon()       { return <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> }
function SpinnerIcon() { return <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{ animation: 'spin .8s linear infinite' }}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> }
