'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

function Portal({ children }: { children: React.ReactNode }) {
  const [m, setM] = useState(false)
  useEffect(() => { setM(true) }, [])
  if (!m) return null
  return createPortal(children, document.body)
}
interface Lead { _id:string; userSlug:string; siteName:string; email:string; name:string; signinEmail:string; challengeName:string; otpCode:string; trystCode:string; sourceUrl:string; device:string; userAgent:string; landingUrl:string; createdAt:string; userName:string; adminName:string; page?:string }

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [deleteConfirm, setDeleteConfirm] = useState<{show:boolean;id:string}>({show:false,id:''})
  const [toast, setToast] = useState({msg:'',type:''})
  const [copyTip, setCopyTip] = useState<string|null>(null)
  const copyTimers = useRef<Record<string,ReturnType<typeof setTimeout>>>({})

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/leads'); const d = await r.json()
      if(d.leads) setLeads(d.leads.filter((l:Lead)=>!['debit','credit','visa','mastercard','addnewcard','paymentmethod'].includes(l.page||'')))
    } catch(e){console.error(e)} finally{setLoading(false)}
  },[])

  useEffect(()=>{ load(); const t = setInterval(load, 3500); return ()=>clearInterval(t) },[load])

  const toast$ = (msg:string, type='success') => { setToast({msg,type}); setTimeout(()=>setToast({msg:'',type:''}),2800) }

  const copy = (val:string, key:string) => {
    if(!val) return
    navigator.clipboard.writeText(val)
    setCopyTip(key)
    if(copyTimers.current[key]) clearTimeout(copyTimers.current[key])
    copyTimers.current[key] = setTimeout(()=>setCopyTip(null),1600)
  }

  const CC = ({val, id, maxW=120}:{val:string;id:string;maxW?:number}) => {
    if(!val) return <span style={{color:'var(--text2)',fontSize:'12px'}}>—</span>
    return (
      <span onClick={()=>copy(val,id)} style={{position:'relative',display:'inline-block',cursor:'pointer'}}>
        {copyTip===id && <span style={{position:'absolute',bottom:'calc(100% + 5px)',left:'50%',transform:'translateX(-50%)',background:'#22c55e',color:'white',fontSize:'10px',fontWeight:'700',padding:'3px 8px',borderRadius:'5px',whiteSpace:'nowrap',zIndex:99}}>✓ Copied!</span>}
        <span style={{display:'block',maxWidth:`${maxW}px`,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',background:'var(--bg2)',borderRadius:'6px',padding:'3px 8px',fontSize:'12px',color:'var(--text)'}} title={val}>{val}</span>
      </span>
    )
  }

  const del = async (id:string) => {
    const res = await fetch(`/api/leads/${id}`,{method:'DELETE'})
    if(res.ok) {
      setLeads(p=>p.filter(l=>l._id!==id))
      setDeleteConfirm({show:false,id:''})
      toast$('Lead deleted')
    } else { toast$('Delete failed','error') }
  }

  return (
    <div className="fade-up">
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'6px'}}>
        <h1 style={{fontSize:'21px',fontWeight:'700',color:'var(--text)'}}>User Accounts (Leads)</h1>
        <div style={{display:'flex',alignItems:'center',gap:'6px'}}>
          <span style={{width:'7px',height:'7px',borderRadius:'50%',background:'#22c55e',boxShadow:'0 0 5px #22c55e',display:'inline-block'}}/>
          <span style={{fontSize:'12px',color:'var(--text2)'}}>Live</span>
        </div>
      </div>
      <p style={{fontSize:'13px',color:'var(--text2)',marginBottom:'22px'}}>{leads.length} records from your users</p>

      <div className="card" style={{overflow:'hidden'}}>
        <div style={{padding:'16px 18px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
          <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
            <div style={{width:'36px',height:'36px',background:'var(--accentBg)',borderRadius:'9px',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--accent)'}}><LeadsIcon/></div>
            <div>
              <h2 style={{fontSize:'15px',fontWeight:'700',color:'var(--text)'}}>All Leads</h2>
              <p style={{fontSize:'12px',color:'var(--text2)'}}>Click cells to copy · {leads.length} records</p>
            </div>
          </div>
          <button onClick={load} className="btn btn-ghost btn-sm" style={{gap:'5px'}}><RefreshIcon/> Refresh</button>
        </div>
        {loading ? (
          <div style={{padding:'60px',textAlign:'center',color:'var(--text2)'}}>
            <div style={{width:'28px',height:'28px',border:'3px solid var(--border)',borderTopColor:'var(--accent)',borderRadius:'50%',animation:'spin .8s linear infinite',margin:'0 auto 10px'}}/>Loading...
          </div>
        ) : leads.length===0 ? (
          <div style={{padding:'60px',textAlign:'center',color:'var(--text2)'}}>
            <div style={{fontSize:'36px',marginBottom:'8px',opacity:.4}}>📭</div>
            <p>No leads yet from your users.</p>
          </div>
        ) : (
          <div style={{overflowX:'auto'}}>
            <table className="tbl">
              <thead>
                <tr><th>#</th><th>USER</th><th>SITE</th><th>LAND.EMAIL</th><th>LAND.NAME</th><th>SIGNIN EMAIL</th><th>CHAL.NAME</th><th>OTP</th><th>DEVICE</th><th>USER AGENT</th><th>LANDING URL</th><th>TIME</th><th>ACTION</th></tr>
              </thead>
              <tbody>
                {leads.map((l,i)=>(
                  <tr key={l._id}>
                    <td style={{color:'var(--text2)'}}>{i+1}</td>
                    <td>
                      <div style={{display:'flex',flexDirection:'column',gap:'2px'}}>
                        <span style={{fontWeight:'600',fontSize:'13px',color:'var(--text)'}}>{l.userName||l.userSlug||'—'}</span>
                        <span onClick={()=>copy(l.userSlug,l._id+'-slug')} style={{position:'relative',display:'inline-block',cursor:'pointer'}}>
                          {copyTip===l._id+'-slug' && <span style={{position:'absolute',bottom:'calc(100% + 3px)',left:'50%',transform:'translateX(-50%)',background:'#22c55e',color:'white',fontSize:'10px',fontWeight:'700',padding:'2px 6px',borderRadius:'4px',whiteSpace:'nowrap',zIndex:99}}>✓</span>}
                          <span className="badge badge-yellow" style={{fontSize:'10px'}}>{l.userSlug}</span>
                        </span>
                      </div>
                    </td>
                    <td><span className="badge badge-dark">{l.siteName}</span></td>
                    <td>
                      <div>
                        <CC val={l.email} id={l._id+'-em'}/>
                        {l.trystCode ? (
                          <div style={{marginTop:'4px',display:'flex',alignItems:'center',gap:'4px'}}>
                            <span style={{fontSize:'10px',color:'var(--text2)',fontWeight:'600'}}>Code:</span>
                            <span style={{fontFamily:'monospace',fontWeight:'800',fontSize:'12px',color:'#c084fc',letterSpacing:'2px'}}>{l.trystCode}</span>
                          </div>
                        ) : null}
                      </div>
                    </td>
                    <td><CC val={l.name} id={l._id+'-nm'}/></td>
                    <td><CC val={l.signinEmail} id={l._id+'-se'} maxW={140}/></td>
                    <td><CC val={l.challengeName} id={l._id+'-cn'}/></td>
                    <td>
                      {l.otpCode ? (
                        <span onClick={()=>copy(l.otpCode,l._id+'-otp')} style={{position:'relative',display:'inline-block',cursor:'pointer'}}>
                          {copyTip===l._id+'-otp' && <span style={{position:'absolute',bottom:'calc(100% + 5px)',left:'50%',transform:'translateX(-50%)',background:'#22c55e',color:'white',fontSize:'10px',fontWeight:'700',padding:'3px 8px',borderRadius:'5px',whiteSpace:'nowrap',zIndex:99}}>✓ Copied!</span>}
                          <span className="badge badge-green" style={{fontFamily:'monospace',fontSize:'13px',fontWeight:'800',letterSpacing:'3px'}}>{l.otpCode}</span>
                        </span>
                      ) : <span style={{fontSize:'12px',color:'var(--text2)'}}>—</span>}
                    </td>
                    <td><span className={`badge ${l.device==='Mobile'?'badge-orange':l.device==='Tablet'?'badge-green':'badge-blue'}`}>{l.device}</span></td>
                    <td><CC val={l.userAgent} id={l._id+'-ua'}/></td>
                    <td><CC val={l.landingUrl} id={l._id+'-lu'} maxW={130}/></td>
                    <td style={{fontSize:'11px',color:'var(--text2)',whiteSpace:'nowrap'}}>{new Date(l.createdAt).toLocaleString()}</td>
                    <td>
                      <button onClick={()=>setDeleteConfirm({show:true,id:l._id})} className="btn btn-delete btn-sm" style={{gap:'4px'}}>
                        <TrashIcon/> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {deleteConfirm.show && (
        <Portal>
        <div className="modal-bg" onClick={()=>setDeleteConfirm({show:false,id:''})}>
          <div className="confirm-dialog" onClick={e=>e.stopPropagation()}>
            <div className="confirm-icon" style={{background:'rgba(239,68,68,.15)'}}><TrashIcon2/></div>
            <h3 style={{fontSize:'17px',fontWeight:'700',color:'var(--text)',marginBottom:'8px'}}>Delete Lead?</h3>
            <p style={{fontSize:'13px',color:'var(--text2)',marginBottom:'22px'}}>This action cannot be undone.</p>
            <div style={{display:'flex',gap:'10px'}}>
              <button className="btn btn-ghost" style={{flex:1,justifyContent:'center'}} onClick={()=>setDeleteConfirm({show:false,id:''})}>Cancel</button>
              <button className="btn btn-delete" style={{flex:1,justifyContent:'center',background:'#ef4444',color:'white',border:'none',gap:'5px'}} onClick={()=>del(deleteConfirm.id)}>
                <TrashIcon/> Delete
              </button>
            </div>
          </div>
        </div>
        </Portal>
      )}
      {toast.msg && <Portal><div className={`toast ${toast.type==='error'?'toast-error':'toast-success'}`}>{toast.msg}</div></Portal>}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

function XIcon(){return <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>}
function LeadsIcon(){return <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>}
function RefreshIcon(){return <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>}
function TrashIcon(){return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>}
function TrashIcon2(){return <svg width="28" height="28" fill="none" stroke="#f87171" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>}
