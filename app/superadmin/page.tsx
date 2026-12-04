'use client'
import { useState, useEffect } from 'react'

export default function SuperAdminPage() {
  const [stats, setStats] = useState({admins:0,users:0,leads:0})
  const [loading, setLoading] = useState(true)

  useEffect(()=>{
    Promise.all([
      fetch('/api/admin').then(r=>r.json()),
      fetch('/api/users').then(r=>r.json()),
      fetch('/api/leads').then(r=>r.json()),
    ]).then(([a,u,l])=>{
      setStats({admins:a.admins?.length||0,users:u.users?.length||0,leads:l.leads?.length||0})
    }).finally(()=>setLoading(false))
  },[])

  const STATS = [
    {label:'TOTAL ADMINS',val:stats.admins,color:'#f59e0b',icon:<ShieldIcon/>},
    {label:'TOTAL USERS',val:stats.users,color:'#6366f1',icon:<UsersIcon/>},
    {label:'TOTAL LEADS',val:stats.leads,color:'#22c55e',icon:<LeadsIcon/>},
  ]

  return (
    <div className="fade-up">
      <h1 style={{fontSize:'21px',fontWeight:'700',color:'var(--text)',marginBottom:'3px'}}>Super Admin Overview</h1>
      <p style={{fontSize:'13px',color:'var(--text2)',marginBottom:'22px'}}>Full system control panel</p>
      {loading ? (
        <div style={{textAlign:'center',padding:'40px',color:'var(--text2)'}}>
          <div style={{width:'28px',height:'28px',border:'3px solid var(--border)',borderTopColor:'#f59e0b',borderRadius:'50%',animation:'spin .8s linear infinite',margin:'0 auto 10px'}}/>
          Loading stats...
        </div>
      ) : (
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:'16px'}}>
          {STATS.map(s=>(
            <div key={s.label} className="stat-card">
              <div>
                <p style={{fontSize:'11px',fontWeight:'700',letterSpacing:'.07em',color:'var(--text2)',marginBottom:'10px'}}>{s.label}</p>
                <p style={{fontSize:'36px',fontWeight:'800',color:'var(--text)',lineHeight:1}}>{s.val}</p>
              </div>
              <div className="stat-icon" style={{background:`${s.color}20`,color:s.color}}>{s.icon}</div>
            </div>
          ))}
        </div>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

function ShieldIcon(){return <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>}
function UsersIcon(){return <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>}
function LeadsIcon(){return <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>}
