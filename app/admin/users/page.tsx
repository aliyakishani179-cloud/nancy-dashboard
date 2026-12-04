'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'

interface User { _id:string; name:string; email:string; slug:string; plainPassword:string; urlGeneratorAccess:boolean; urlGeneratorPageEnabled:boolean; permissions:Record<string,boolean> }
interface AdminData {
  permissions?: { canCreateUsers:boolean; canDeleteUsers:boolean; canViewLeads:boolean }
  allowedSitePages?: Record<string, boolean>
  urlGeneratorPageAccess?: boolean
}

const ALL_PAGES = [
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

type PageKey = typeof ALL_PAGES[number]['key']

// Portal wrapper - renders children directly into document.body
function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null
  return createPortal(children, document.body)
}
export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [adminData, setAdminData] = useState<AdminData>({})
  const [pageAccessUser, setPageAccessUser] = useState<User|null>(null)
  const [viewAllowedUser, setViewAllowedUser] = useState<User|null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({name:'',email:'',password:''})
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState({msg:'',type:''})
  const [deleteConfirm, setDeleteConfirm] = useState<{show:boolean;id:string;name:string}>({show:false,id:'',name:''})
  const [revealPw, setRevealPw] = useState<Record<string,boolean>>({})
  const [copyTip, setCopyTip] = useState<string|null>(null)
  const copyTimers = useRef<Record<string,ReturnType<typeof setTimeout>>>({})

  const load = useCallback(async () => {
    try { const r = await fetch('/api/users'); const d = await r.json(); if(d.users) setUsers(d.users) }
    catch(e){console.error(e)} finally{setLoading(false)}
  },[])

  useEffect(() => {
    load()

    // Poll admin data every 3s — picks up SuperAdmin permission changes in realtime
    const fetchAdminData = () => {
      fetch('/api/auth/me').then(r=>r.json()).then(d=>{
        if(d.user) setAdminData({ permissions: d.user.permissions, allowedSitePages: d.user.allowedSitePages, urlGeneratorPageAccess: d.user.urlGeneratorPageAccess })
      }).catch(()=>{})
    }

    fetchAdminData()
    const t = setInterval(fetchAdminData, 3000)
    return () => clearInterval(t)
  }, [load])

  const toast$ = (msg:string, type='success') => { setToast({msg,type}); setTimeout(()=>setToast({msg:'',type:''}),2800) }

  const copy = (val:string, key:string) => {
    if(!val) return
    navigator.clipboard.writeText(val)
    setCopyTip(key)
    if(copyTimers.current[key]) clearTimeout(copyTimers.current[key])
    copyTimers.current[key] = setTimeout(()=>setCopyTip(null),1600)
  }

  const allowedPages = ALL_PAGES.filter(p =>
    !adminData.allowedSitePages || adminData.allowedSitePages[p.key] !== false
  )

  const del = async (id:string) => {
    await fetch(`/api/users/${id}`,{method:'DELETE'})
    setUsers(p=>p.filter(u=>u._id!==id))
    setDeleteConfirm({show:false,id:'',name:''})
    toast$('User deleted')
  }

  // URL ACCESS toggle — controls My Links section visibility
  const toggleAccess = (u:User) => {
    setUsers(p=>p.map(x=>x._id===u._id?{...x,urlGeneratorAccess:!x.urlGeneratorAccess}:x))
    fetch(`/api/users/${u._id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({urlGeneratorAccess:!u.urlGeneratorAccess})})
      .catch(()=>setUsers(p=>p.map(x=>x._id===u._id?{...x,urlGeneratorAccess:u.urlGeneratorAccess}:x)))
  }

  // URL GEN toggle — controls URL Generator page section visibility (separate)
  const toggleUrlGenPage = (u:User) => {
    const newVal = !u.urlGeneratorPageEnabled
    setUsers(p=>p.map(x=>x._id===u._id?{...x,urlGeneratorPageEnabled:newVal}:x))
    fetch(`/api/users/${u._id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({urlGeneratorPageEnabled:newVal})})
      .catch(()=>setUsers(p=>p.map(x=>x._id===u._id?{...x,urlGeneratorPageEnabled:u.urlGeneratorPageEnabled}:x)))
  }

  const togglePerm = (u:User, page:PageKey) => {
    const newPerms = {...u.permissions,[page]:!u.permissions[page]}
    setUsers(p=>p.map(x=>x._id===u._id?{...x,permissions:newPerms}:x))
    // Also update pageAccessUser so modal reflects change immediately
    if(pageAccessUser?._id === u._id) setPageAccessUser(prev => prev ? {...prev, permissions: newPerms} : prev)
    fetch(`/api/users/${u._id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({permissions:newPerms})})
      .catch(()=>setUsers(p=>p.map(x=>x._id===u._id?{...x,permissions:u.permissions}:x)))
  }

  const addUser = async () => {
    if(!form.name||!form.email||!form.password){toast$('All fields required','error');return}
    setAdding(true)
    const r = await fetch('/api/users',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)})
    const d = await r.json()
    if(d.success){ await load(); setShowAdd(false); setForm({name:'',email:'',password:''}); toast$('User created!') }
    else toast$(d.error||'Error','error')
    setAdding(false)
  }

  const canCreate = adminData.permissions?.canCreateUsers !== false
  const canDelete = adminData.permissions?.canDeleteUsers !== false
  // SuperAdmin can turn off URL Generator for this admin's users
  const adminUrlGenEnabled = adminData.urlGeneratorPageAccess !== false

  return (
    <div className="fade-up">
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'20px'}}>
        <div>
          <h1 style={{fontSize:'21px',fontWeight:'700',color:'var(--text)'}}>User List</h1>
          <p style={{fontSize:'13px',color:'var(--text2)',marginTop:'2px'}}>{users.length} users in your panel</p>
        </div>
        {canCreate && (
          <button onClick={()=>setShowAdd(true)} className="btn btn-primary" style={{gap:'6px'}}>
            <PlusIcon/> Add User
          </button>
        )}
      </div>

      <div className="card" style={{overflow:'hidden'}}>
        <div style={{padding:'16px 18px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',gap:'10px'}}>
          <div style={{width:'36px',height:'36px',background:'var(--accentBg)',borderRadius:'9px',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--accent)'}}><UsersIcon/></div>
          <div>
            <h2 style={{fontSize:'15px',fontWeight:'700',color:'var(--text)'}}>Accounts Information</h2>
            <p style={{fontSize:'12px',color:'var(--text2)'}}>Manage access and page permissions</p>
          </div>
        </div>

        {loading ? (
          <div style={{padding:'60px',textAlign:'center',color:'var(--text2)'}}>
            <div style={{width:'28px',height:'28px',border:'3px solid var(--border)',borderTopColor:'var(--accent)',borderRadius:'50%',animation:'spin .8s linear infinite',margin:'0 auto 10px'}}/>
            Loading...
          </div>
        ) : users.length===0 ? (
          <div style={{padding:'60px',textAlign:'center',color:'var(--text2)'}}>
            <div style={{fontSize:'36px',marginBottom:'8px',opacity:.4}}>👤</div>
            <p>No users yet.{canCreate?' Add your first user.':''}</p>
          </div>
        ) : (
          <div style={{overflowX:'auto'}}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>#</th><th>NAME</th><th>USER ID</th><th>EMAIL</th><th>PASSWORD</th>
                  <th>ALLOWED PAGES</th><th>URL ACCESS</th>{adminUrlGenEnabled && <th>URL GEN</th>}<th>PAGE ACCESS</th>
                  {canDelete && <th>ACTION</th>}
                </tr>
              </thead>
              <tbody>
                {users.map((u,i)=>(
                  <tr key={u._id}>
                    <td style={{color:'var(--text2)'}}>{i+1}</td>
                    <td><span onClick={()=>copy(u.name,u._id+'-nm')} style={{position:'relative',display:'inline-block',cursor:'pointer',fontWeight:'600'}}>{copyTip===u._id+'-nm'&&<span style={{position:'absolute',bottom:'calc(100%+5px)',left:'50%',transform:'translateX(-50%)',background:'#22c55e',color:'white',fontSize:'10px',fontWeight:'700',padding:'3px 8px',borderRadius:'5px',whiteSpace:'nowrap',zIndex:9}}>✓ Copied!</span>}{u.name}</span></td>
                    <td>
                      <span onClick={()=>copy(u._id,u._id+'-id')} style={{position:'relative',display:'inline-block',cursor:'pointer'}}>
                        {copyTip===u._id+'-id' && <span style={{position:'absolute',bottom:'calc(100% + 5px)',left:'50%',transform:'translateX(-50%)',background:'#22c55e',color:'white',fontSize:'10px',fontWeight:'700',padding:'3px 8px',borderRadius:'5px',whiteSpace:'nowrap',zIndex:9}}>✓ Copied!</span>}
                        <span style={{display:'block',maxWidth:'110px',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',background:'var(--bg2)',borderRadius:'6px',padding:'3px 8px',fontSize:'11px',color:'var(--text2)',fontFamily:'monospace'}} title={u._id}>{u._id}</span>
                      </span>
                    </td>
                    <td><span onClick={()=>copy(u.email,u._id+'-em')} style={{position:'relative',display:'inline-block',cursor:'pointer',color:'var(--text2)'}}>{copyTip===u._id+'-em'&&<span style={{position:'absolute',bottom:'calc(100%+5px)',left:'50%',transform:'translateX(-50%)',background:'#22c55e',color:'white',fontSize:'10px',fontWeight:'700',padding:'3px 8px',borderRadius:'5px',whiteSpace:'nowrap',zIndex:9}}>✓ Copied!</span>}{u.email}</span></td>
                    <td>
                      <button className="pw-reveal" style={{position:'relative'}} onClick={()=>{setRevealPw(p=>({...p,[u._id]:!p[u._id]}));if(u.plainPassword)copy(u.plainPassword,u._id+'-pw')}}>{copyTip===u._id+'-pw'&&<span style={{position:'absolute',bottom:'calc(100%+5px)',left:'50%',transform:'translateX(-50%)',background:'#22c55e',color:'white',fontSize:'10px',fontWeight:'700',padding:'3px 8px',borderRadius:'5px',whiteSpace:'nowrap',zIndex:9}}>✓ Copied!</span>}{revealPw[u._id]?(u.plainPassword||'(hidden)'):'••••••••'}</button>
                    </td>
                    <td>
                      <button onClick={() => setViewAllowedUser(u)} className="btn btn-ghost btn-sm" style={{gap:'5px',whiteSpace:'nowrap',fontSize:'11px'}}>
                        <EyeIcon/> View Allowed Pages
                      </button>
                    </td>
                    <td>
                      <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                        <label className="toggle">
                          <input type="checkbox" checked={u.urlGeneratorAccess} onChange={()=>toggleAccess(u)}/>
                          <span className="toggle-slider"/>
                        </label>
                        <span style={{color:u.urlGeneratorAccess?'#4ade80':'#f87171',fontWeight:'700',fontSize:'12px'}}>{u.urlGeneratorAccess?'ON':'OFF'}</span>
                      </div>
                    </td>
                    {adminUrlGenEnabled && (
                      <td>
                        <div style={{display:'flex',alignItems:'center',gap:'7px'}}>
                          <label className="toggle">
                            <input type="checkbox" checked={!!u.urlGeneratorPageEnabled} onChange={()=>toggleUrlGenPage(u)}/>
                            <span className="toggle-slider"/>
                          </label>
                          <span style={{color:u.urlGeneratorPageEnabled?'#4ade80':'#f87171',fontWeight:'700',fontSize:'12px'}}>{u.urlGeneratorPageEnabled?'ON':'OFF'}</span>
                        </div>
                      </td>
                    )}
                    <td>
                      <button onClick={() => setPageAccessUser(u)} className="btn btn-ghost btn-sm" style={{gap:'5px',whiteSpace:'nowrap'}}>
                        <LockIcon size={12}/> Page Access
                      </button>
                    </td>
                    {canDelete && (
                      <td>
                        <button onClick={()=>setDeleteConfirm({show:true,id:u._id,name:u.name})} className="btn btn-delete btn-sm" style={{gap:'4px'}}>
                          <TrashIcon/> Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View Allowed Pages popup — shows which pages the user can access (read-only) */}
      {viewAllowedUser && (
        <Portal>
          <div className="modal-bg" onClick={() => setViewAllowedUser(null)}>
            <div className="modal" onClick={e=>e.stopPropagation()} style={{maxWidth:'480px'}}>
              <div className="modal-header">
                <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
                  <div style={{width:'34px',height:'34px',background:'var(--accentBg)',borderRadius:'8px',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--accent)'}}><EyeIcon/></div>
                  <div>
                    <span className="modal-title">Allowed Pages</span>
                    <p style={{fontSize:'11px',color:'var(--text2)',marginTop:'1px'}}>{viewAllowedUser.name} · {viewAllowedUser.email}</p>
                  </div>
                </div>
                <button className="modal-close" onClick={() => setViewAllowedUser(null)}><XIcon/></button>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'7px'}}>
                {allowedPages.map(p => {
                  const on = viewAllowedUser.permissions[p.key] !== false
                  return (
                    <div key={p.key} style={{background: on ? `${p.color}14` : 'var(--bg2)', border:`1px solid ${on ? p.color+'40' : 'var(--border)'}`, borderRadius:'8px', padding:'8px 10px', display:'flex', alignItems:'center', gap:'7px', opacity: on ? 1 : 0.4}}>
                      <span style={{width:'7px',height:'7px',borderRadius:'50%',background: on ? '#4ade80' : '#f87171',flexShrink:0}}/>
                      <span style={{fontSize:'12px',fontWeight:'600',color: on ? p.color : 'var(--text2)'}}>{p.label}</span>
                    </div>
                  )
                })}
              </div>
              <div style={{marginTop:'14px',display:'flex',gap:'10px',fontSize:'12px',color:'var(--text2)',borderTop:'1px solid var(--border)',paddingTop:'12px'}}>
                <span style={{display:'flex',alignItems:'center',gap:'5px'}}><span style={{width:'7px',height:'7px',borderRadius:'50%',background:'#4ade80',display:'inline-block'}}/>Active</span>
                <span style={{display:'flex',alignItems:'center',gap:'5px'}}><span style={{width:'7px',height:'7px',borderRadius:'50%',background:'#f87171',display:'inline-block'}}/>Disabled</span>
              </div>
              <div style={{marginTop:'14px'}}>
                <button onClick={() => setViewAllowedUser(null)} className="btn btn-ghost" style={{width:'100%',justifyContent:'center'}}>Close</button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* Page Access Modal — via Portal into document.body */}
      {pageAccessUser && (
        <Portal>
          <div className="modal-bg" onClick={()=>setPageAccessUser(null)}>
            <div className="modal" onClick={e=>e.stopPropagation()} style={{maxWidth:'400px'}}>
              <div className="modal-header">
                <div style={{display:'flex',alignItems:'center',gap:'12px'}}>
                  <div style={{width:'40px',height:'40px',background:'var(--accentBg)',borderRadius:'10px',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--accent)',flexShrink:0}}>
                    <LockIcon size={16}/>
                  </div>
                  <div>
                    <span className="modal-title">Page Access</span>
                    <p style={{fontSize:'12px',color:'var(--text)',fontWeight:'600',marginTop:'2px'}}>{pageAccessUser.name}</p>
                    <p style={{fontSize:'11px',color:'var(--text2)',marginTop:'1px'}}>{pageAccessUser.email}</p>
                  </div>
                </div>
                <button className="modal-close" onClick={()=>setPageAccessUser(null)}><XIcon/></button>
              </div>
              {allowedPages.length===0 ? (
                <p style={{fontSize:'13px',color:'var(--text2)',textAlign:'center',padding:'20px 0'}}>No pages available.</p>
              ) : (
                <div style={{display:'flex',flexDirection:'column',gap:'4px'}}>
                  {allowedPages.map(({key,label,color})=>(
                    <div key={key}
                      onClick={()=>togglePerm(pageAccessUser,key)}
                      style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 14px',borderRadius:'10px',cursor:'pointer',background:'var(--bg2)',border:'1px solid var(--border)',transition:'border-color .15s'}}
                      onMouseEnter={e=>(e.currentTarget.style.borderColor='var(--accent)')}
                      onMouseLeave={e=>(e.currentTarget.style.borderColor='var(--border)')}>
                      <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
                        <span style={{width:'10px',height:'10px',borderRadius:'50%',background:color,display:'inline-block',flexShrink:0}}/>
                        <span style={{fontSize:'14px',fontWeight:'600',color:'var(--text)'}}>{label}</span>
                      </div>
                      <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                        <span style={{fontSize:'12px',fontWeight:'700',color:pageAccessUser.permissions[key]?'#4ade80':'#f87171'}}>
                          {pageAccessUser.permissions[key]?'ON':'OFF'}
                        </span>
                        <label className="toggle" onClick={e=>e.stopPropagation()}>
                          <input type="checkbox" checked={!!pageAccessUser.permissions[key]} onChange={()=>togglePerm(pageAccessUser,key)}/>
                          <span className="toggle-slider"/>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div style={{marginTop:'20px'}}>
                <button onClick={()=>setPageAccessUser(null)} className="btn btn-ghost" style={{width:'100%',justifyContent:'center'}}>Done</button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* Add User Modal — via Portal */}
      {showAdd && canCreate && (
        <Portal>
          <div className="modal-bg" onClick={()=>setShowAdd(false)}>
            <div className="modal" onClick={e=>e.stopPropagation()}>
              <div className="modal-header">
                <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
                  <div style={{width:'36px',height:'36px',background:'var(--accentBg)',borderRadius:'9px',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--accent)'}}><UsersIcon/></div>
                  <span className="modal-title">Add New User</span>
                </div>
                <button className="modal-close" onClick={()=>setShowAdd(false)}><XIcon/></button>
              </div>
              {(['name','email','password'] as const).map(f=>(
                <div key={f} style={{marginBottom:'14px'}}>
                  <label style={{fontSize:'12px',fontWeight:'600',color:'var(--text2)',textTransform:'capitalize',display:'block',marginBottom:'6px'}}>{f}</label>
                  <input className="inp" type={f==='password'?'password':f==='email'?'email':'text'} value={form[f]} onChange={e=>setForm(p=>({...p,[f]:e.target.value}))} placeholder={`Enter ${f}`} onKeyDown={e=>e.key==='Enter'&&addUser()}/>
                </div>
              ))}
              <div style={{display:'flex',gap:'10px',marginTop:'20px'}}>
                <button onClick={()=>setShowAdd(false)} className="btn btn-ghost" style={{flex:1,justifyContent:'center'}}>Cancel</button>
                <button onClick={addUser} disabled={adding} className="btn btn-primary" style={{flex:1,justifyContent:'center',gap:'6px'}}>
                  {adding?<><SpinnerIcon/>Adding...</>:<><PlusIcon/>Add User</>}
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* Delete Confirm — via Portal */}
      {deleteConfirm.show && canDelete && (
        <Portal>
          <div className="modal-bg" onClick={()=>setDeleteConfirm({show:false,id:'',name:''})}>
            <div className="confirm-dialog" onClick={e=>e.stopPropagation()}>
              <div className="confirm-icon" style={{background:'rgba(239,68,68,.15)'}}><TrashIcon2/></div>
              <h3 style={{fontSize:'17px',fontWeight:'700',color:'var(--text)',marginBottom:'8px'}}>Delete User?</h3>
              <p style={{fontSize:'13px',color:'var(--text2)',marginBottom:'22px'}}>Delete <strong style={{color:'var(--text)'}}>{deleteConfirm.name}</strong>? This cannot be undone.</p>
              <div style={{display:'flex',gap:'10px'}}>
                <button className="btn btn-ghost" style={{flex:1,justifyContent:'center'}} onClick={()=>setDeleteConfirm({show:false,id:'',name:''})}>Cancel</button>
                <button className="btn btn-delete" style={{flex:1,justifyContent:'center',background:'#ef4444',color:'white',border:'none',gap:'5px'}} onClick={()=>del(deleteConfirm.id)}>
                  <TrashIcon/> Delete
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {toast.msg && (
        <Portal>
          <div className={`toast ${toast.type==='error'?'toast-error':'toast-success'}`}>{toast.msg}</div>
        </Portal>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}@keyframes slideIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  )
}

function PlusIcon(){return <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>}
function UsersIcon(){return <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>}
function LockIcon({size=12}:{size?:number}){return <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>}
function EyeIcon(){return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>}
function TrashIcon(){return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>}
function TrashIcon2(){return <svg width="28" height="28" fill="none" stroke="#f87171" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>}
function XIcon(){return <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>}
function SpinnerIcon(){return <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{animation:'spin .8s linear infinite'}}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>}
