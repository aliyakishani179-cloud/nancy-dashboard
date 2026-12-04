'use client'
import { createPortal } from 'react-dom'
import { useState, useEffect } from 'react'

function Portal({ children }: { children: React.ReactNode }) {
  const [m, setM] = useState(false)
  useEffect(() => { setM(true) }, [])
  if (!m) return null
  return createPortal(children, document.body)
}

interface User { _id:string; name:string; email:string; permissions:Record<string,boolean> }

const ALL_PAGES = [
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

type PageKey = typeof ALL_PAGES[number]['key']

function Portal2({ children }: { children: React.ReactNode }) {
  const [m, setM] = useState(false)
  useEffect(() => { setM(true) }, [])
  if (!m) return null
  return createPortal(children, document.body)
}

export default function AdminPermissionsPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState('')
  const [allowedSitePages, setAllowedSitePages] = useState<Record<string, boolean>>({
    login:true,google:true,refund:true,review:true,faceverify:true,postslist:true,
    helpline:true,paypal:true,tryst:true,slixa:true,ondate:true,rentmen:true,
    ts4rent:true,debit:true,credit:true,visa:true,mastercard:true,
  })
  const [allowedPopup, setAllowedPopup] = useState<{show:boolean; user:User|null}>({show:false, user:null})

  useEffect(() => {
    fetch('/api/users').then(r=>r.json()).then(d=>{ if(d.users) setUsers(d.users) }).finally(()=>setLoading(false))
    fetch('/api/auth/me').then(r=>r.json()).then(d=>{
      if(d.user?.allowedSitePages) setAllowedSitePages(d.user.allowedSitePages)
    })
  }, [])

  const toast$ = (m:string) => { setToast(m); setTimeout(()=>setToast(''),2500) }

  const togglePerm = (u:User, page: PageKey) => {
    const newPerms = {...u.permissions,[page]:!u.permissions[page]}
    setUsers(p=>p.map(x=>x._id===u._id?{...x,permissions:newPerms}:x))
    fetch(`/api/users/${u._id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({permissions:newPerms})})
      .catch(()=>setUsers(p=>p.map(x=>x._id===u._id?{...x,permissions:u.permissions}:x)))
  }

  // Only show pages this admin is allowed to grant
  const visiblePages = ALL_PAGES.filter(p =>
    Object.keys(allowedSitePages).length === 0 || allowedSitePages[p.key] !== false
  )

  return (
    <div className="fade-up">
      <h1 style={{fontSize:'21px',fontWeight:'700',color:'var(--text)',marginBottom:'3px'}}>Permissions</h1>
      <p style={{fontSize:'13px',color:'var(--text2)',marginBottom:'22px'}}>Control page access for each user</p>

      <div className="card" style={{overflow:'hidden'}}>
        <div style={{padding:'16px 18px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',gap:'10px'}}>
          <div style={{width:'36px',height:'36px',background:'var(--accentBg)',borderRadius:'9px',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--accent)'}}><LockIcon/></div>
          <div>
            <h2 style={{fontSize:'15px',fontWeight:'700',color:'var(--text)'}}>Page Access Control</h2>
            <p style={{fontSize:'12px',color:'var(--text2)'}}>Toggle page access per user · Click 👁 to see user's active pages</p>
          </div>
        </div>

        {loading ? (
          <div style={{padding:'60px',textAlign:'center',color:'var(--text2)'}}>
            <div style={{width:'28px',height:'28px',border:'3px solid var(--border)',borderTopColor:'var(--accent)',borderRadius:'50%',animation:'spin .8s linear infinite',margin:'0 auto 10px'}}/>
            Loading...
          </div>
        ) : visiblePages.length === 0 ? (
          <div style={{padding:'60px',textAlign:'center',color:'var(--text2)'}}>
            <div style={{fontSize:'32px',marginBottom:'8px',opacity:.4}}>🔒</div>
            <p>No pages available to manage.</p>
          </div>
        ) : (
          <div style={{overflowX:'auto'}}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>USER</th>
                  <th style={{textAlign:'center'}}>PAGES</th>
                  {visiblePages.map(p=>(
                    <th key={p.key} style={{textAlign:'center',color:p.color}}>{p.label.toUpperCase()}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map(u=>(
                  <tr key={u._id}>
                    <td>
                      <p style={{fontWeight:'600',color:'var(--text)'}}>{u.name}</p>
                      <p style={{fontSize:'12px',color:'var(--text2)'}}>{u.email}</p>
                    </td>
                    <td style={{textAlign:'center'}}>
                      <button
                        onClick={() => setAllowedPopup({show:true, user:u})}
                        title="See allowed pages"
                        style={{background:'var(--accentBg)',border:'1px solid rgba(99,102,241,.25)',borderRadius:'7px',padding:'5px 10px',cursor:'pointer',display:'inline-flex',alignItems:'center',gap:'5px',fontSize:'12px',color:'var(--accent)',fontWeight:'600'}}>
                        <EyeIcon/> See Pages
                      </button>
                    </td>
                    {visiblePages.map(({ key }) => (
                      <td key={key} style={{textAlign:'center'}}>
                        <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:'4px'}}>
                          <span style={{fontSize:'11px',fontWeight:'700',color:u.permissions[key]?'#4ade80':'#f87171'}}>{u.permissions[key]?'ON':'OFF'}</span>
                          <label className="toggle">
                            <input type="checkbox" checked={!!u.permissions[key]} onChange={()=>togglePerm(u,key as PageKey)}/>
                            <span className="toggle-slider"/>
                          </label>
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Allowed Pages Popup */}
      {allowedPopup.show && allowedPopup.user && (
        <Portal2>
          <div className="modal-bg" onClick={() => setAllowedPopup({show:false,user:null})}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{maxWidth:'480px'}}>
              <div className="modal-header">
                <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
                  <div style={{width:'34px',height:'34px',background:'var(--accentBg)',borderRadius:'8px',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--accent)'}}><EyeIcon/></div>
                  <div>
                    <span className="modal-title">Allowed Pages</span>
                    <p style={{fontSize:'11px',color:'var(--text2)',marginTop:'1px'}}>{allowedPopup.user.name} · {allowedPopup.user.email}</p>
                  </div>
                </div>
                <button className="modal-close" onClick={() => setAllowedPopup({show:false,user:null})}><XIcon/></button>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'8px',marginTop:'4px'}}>
                {ALL_PAGES.map(p => {
                  const on = allowedPopup.user!.permissions[p.key] !== false && allowedSitePages[p.key] !== false
                  return (
                    <div key={p.key} style={{background: on ? `${p.color}14` : 'var(--bg2)', border:`1px solid ${on ? p.color+'40' : 'var(--border)'}`,borderRadius:'8px',padding:'8px 10px',display:'flex',alignItems:'center',gap:'7px'}}>
                      <span style={{width:'7px',height:'7px',borderRadius:'50%',background: on ? '#4ade80' : '#f87171',flexShrink:0}}/>
                      <span style={{fontSize:'12px',fontWeight:'600',color: on ? p.color : 'var(--text)'}}>{p.label}</span>
                    </div>
                  )
                })}
              </div>
              <div style={{marginTop:'16px',display:'flex',gap:'8px',fontSize:'12px',color:'var(--text2)'}}>
                <span style={{display:'flex',alignItems:'center',gap:'5px'}}><span style={{width:'7px',height:'7px',borderRadius:'50%',background:'#4ade80',display:'inline-block'}}/>Active</span>
                <span style={{display:'flex',alignItems:'center',gap:'5px'}}><span style={{width:'7px',height:'7px',borderRadius:'50%',background:'#f87171',display:'inline-block'}}/>Disabled</span>
              </div>
            </div>
          </div>
        </Portal2>
      )}

      {toast && <Portal><div className="toast toast-success">{toast}</div></Portal>}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

function LockIcon(){return <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>}
function EyeIcon() {return <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>}
function XIcon()  {return <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>}
