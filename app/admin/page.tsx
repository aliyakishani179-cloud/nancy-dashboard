'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'

export default function AdminPage() {
  const [users, setUsers] = useState<{_id:string;name:string;email:string;slug:string;urlGeneratorAccess:boolean}[]>([])
  const [leads, setLeads] = useState<{_id:string}[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(()=>{
    Promise.all([
      fetch('/api/users').then(r=>r.json()),
      fetch('/api/leads').then(r=>r.json()),
    ]).then(([u,l])=>{
      if(u.users) setUsers(u.users)
      if(l.leads) setLeads(l.leads)
    }).finally(()=>setLoading(false))
  },[])

  const STATS = [
    {label:'Total Users',val:users.length,color:'#6366f1',icon:<UsersIcon/>},
    {label:'Active Users',val:users.filter(u=>u.urlGeneratorAccess).length,color:'#22c55e',icon:<ActiveIcon/>},
    {label:'Inactive',val:users.filter(u=>!u.urlGeneratorAccess).length,color:'#ef4444',icon:<InactiveIcon/>},
    {label:'Total Leads',val:leads.length,color:'#f59e0b',icon:<LeadsIcon/>},
  ]

  return (
    <div className="fade-up">
      <h1 style={{fontSize:'21px',fontWeight:'700',color:'var(--text)',marginBottom:'3px'}}>Dashboard Overview</h1>
      <p style={{fontSize:'13px',color:'var(--text2)',marginBottom:'22px'}}>Manage your users and monitor activity</p>

      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:'16px',marginBottom:'24px'}}>
        {STATS.map(s=>(
          <div key={s.label} className="stat-card">
            <div>
              <p style={{fontSize:'11px',fontWeight:'700',letterSpacing:'.07em',color:'var(--text2)',marginBottom:'10px'}}>{s.label}</p>
              <p style={{fontSize:'34px',fontWeight:'800',color:'var(--text)',lineHeight:1}}>{s.val}</p>
            </div>
            <div className="stat-icon" style={{background:`${s.color}20`,color:s.color}}>{s.icon}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{overflow:'hidden'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'16px 18px',borderBottom:'1px solid var(--border)'}}>
          <div>
            <h2 style={{fontSize:'15px',fontWeight:'700',color:'var(--text)'}}>Recent Users</h2>
            <p style={{fontSize:'12px',color:'var(--text2)'}}>Latest 5 users</p>
          </div>
          <Link href="/admin/users" style={{textDecoration:'none'}}>
            <button className="btn btn-primary btn-sm" style={{gap:'5px'}}><ArrowIcon/> See All</button>
          </Link>
        </div>
        {loading ? (
          <div style={{padding:'40px',textAlign:'center',color:'var(--text2)'}}>
            <div style={{width:'24px',height:'24px',border:'3px solid var(--border)',borderTopColor:'var(--accent)',borderRadius:'50%',animation:'spin .8s linear infinite',margin:'0 auto 8px'}}/>
            Loading...
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr><th>#</th><th>NAME</th><th>EMAIL</th><th>URL ACCESS</th><th>ACTION</th></tr>
            </thead>
            <tbody>
              {users.slice(0,5).map((u,i)=>(
                <tr key={u._id}>
                  <td style={{color:'var(--text2)'}}>{i+1}</td>
                  <td style={{fontWeight:'600'}}>{u.name}</td>
                  <td style={{color:'var(--text2)'}}>{u.email}</td>
                  <td>
                    <span style={{color:u.urlGeneratorAccess?'#4ade80':'#f87171',fontWeight:'700',fontSize:'12px'}}>{u.urlGeneratorAccess?'ON':'OFF'}</span>
                  </td>
                  <td>
                    <Link href="/admin/users" style={{textDecoration:'none'}}>
                      <button className="btn btn-ghost btn-sm">Manage</button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

function UsersIcon(){return <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>}
function ActiveIcon(){return <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>}
function InactiveIcon(){return <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>}
function LeadsIcon(){return <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>}
function ArrowIcon(){return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>}
