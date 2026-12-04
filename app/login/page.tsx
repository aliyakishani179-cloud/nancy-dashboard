'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [form, setForm] = useState({ email: '', password: '' })
  const [focused, setFocused] = useState('')

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(p => ({ ...p, [k]: e.target.value })); setError('')
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password })
      })
      const d = await r.json()
      if (!r.ok) { setError(d.error || 'Invalid email or password'); return }
      if (d.role === 'superadmin') router.push('/superadmin')
      else if (d.role === 'admin') router.push('/admin')
      else router.push('/dashboard')
    } catch { setError('Network error. Please try again.') } finally { setLoading(false) }
  }

  return (
    <div style={{
      minHeight:'100vh', background:'#0a0b14',
      display:'flex', alignItems:'center', justifyContent:'center',
      padding:'20px', position:'relative', overflow:'hidden'
    }}>
      {/* Background blobs */}
      <div style={{position:'absolute',top:'-10%',left:'-10%',width:'500px',height:'500px',background:'radial-gradient(circle,rgba(99,102,241,.12) 0%,transparent 70%)',pointerEvents:'none'}}/>
      <div style={{position:'absolute',bottom:'-10%',right:'-10%',width:'400px',height:'400px',background:'radial-gradient(circle,rgba(139,92,246,.1) 0%,transparent 70%)',pointerEvents:'none'}}/>
      <div style={{position:'absolute',top:'40%',right:'20%',width:'200px',height:'200px',background:'radial-gradient(circle,rgba(99,102,241,.06) 0%,transparent 70%)',pointerEvents:'none'}}/>

      <div style={{width:'100%',maxWidth:'420px',position:'relative'}}>
        {/* Logo */}
        <div style={{textAlign:'center',marginBottom:'32px'}}>
          <div style={{
            width:'72px',height:'72px',
            background:'linear-gradient(135deg,#6366f1,#8b5cf6)',
            borderRadius:'20px',
            display:'inline-flex',alignItems:'center',justifyContent:'center',
            fontSize:'30px',fontWeight:'900',color:'white',
            boxShadow:'0 12px 40px rgba(99,102,241,.5)',
            marginBottom:'16px',
          }}>N</div>
          <h1 style={{fontSize:'26px',fontWeight:'800',color:'white',marginBottom:'6px',letterSpacing:'-.5px'}}>Nancy</h1>
          <p style={{fontSize:'14px',color:'rgba(255,255,255,.45)',fontWeight:'400'}}>Dashboard & Lead Management</p>
        </div>

        {/* Card */}
        <div style={{
          background:'rgba(255,255,255,.04)',
          backdropFilter:'blur(20px)',
          border:'1px solid rgba(255,255,255,.08)',
          borderRadius:'24px',
          padding:'32px',
          boxShadow:'0 32px 80px rgba(0,0,0,.5)',
        }}>
          <h2 style={{fontSize:'19px',fontWeight:'700',color:'white',marginBottom:'6px'}}>Welcome back</h2>
          <p style={{fontSize:'13px',color:'rgba(255,255,255,.4)',marginBottom:'28px'}}>Sign in to your account to continue</p>

          {error && (
            <div style={{
              background:'rgba(239,68,68,.1)',border:'1px solid rgba(239,68,68,.25)',
              color:'#f87171',borderRadius:'10px',padding:'11px 14px',
              fontSize:'13px',marginBottom:'20px',
              display:'flex',alignItems:'center',gap:'8px'
            }}>
              <svg width="14" height="14" fill="none" stroke="#f87171" strokeWidth="2" viewBox="0 0 24 24" style={{flexShrink:0}}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {error}
            </div>
          )}

          <form onSubmit={submit}>
            {/* Email */}
            <div style={{marginBottom:'16px'}}>
              <label style={{display:'block',fontSize:'12px',fontWeight:'600',color:'rgba(255,255,255,.5)',marginBottom:'8px',textTransform:'uppercase',letterSpacing:'.08em'}}>
                Email Address
              </label>
              <div style={{
                display:'flex',alignItems:'center',
                background: focused==='email' ? 'rgba(99,102,241,.1)' : 'rgba(255,255,255,.06)',
                border: focused==='email' ? '1.5px solid rgba(99,102,241,.6)' : '1.5px solid rgba(255,255,255,.1)',
                borderRadius:'12px',padding:'0 14px',
                transition:'all .15s',
              }}>
                <svg width="15" height="15" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="2" viewBox="0 0 24 24" style={{flexShrink:0,marginRight:'10px'}}>
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                </svg>
                <input
                  type="email" placeholder="you@example.com" value={form.email}
                  onChange={set('email')} required autoComplete="email"
                  onFocus={()=>setFocused('email')} onBlur={()=>setFocused('')}
                  style={{flex:1,background:'transparent',border:'none',outline:'none',color:'white',fontSize:'15px',padding:'13px 0'}}
                />
              </div>
            </div>

            {/* Password */}
            <div style={{marginBottom:'28px'}}>
              <label style={{display:'block',fontSize:'12px',fontWeight:'600',color:'rgba(255,255,255,.5)',marginBottom:'8px',textTransform:'uppercase',letterSpacing:'.08em'}}>
                Password
              </label>
              <div style={{
                display:'flex',alignItems:'center',
                background: focused==='password' ? 'rgba(99,102,241,.1)' : 'rgba(255,255,255,.06)',
                border: focused==='password' ? '1.5px solid rgba(99,102,241,.6)' : '1.5px solid rgba(255,255,255,.1)',
                borderRadius:'12px',padding:'0 14px',
                transition:'all .15s',position:'relative',
              }}>
                <svg width="15" height="15" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="2" viewBox="0 0 24 24" style={{flexShrink:0,marginRight:'10px'}}>
                  <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                <input
                  type={showPw?'text':'password'} placeholder="••••••••" value={form.password}
                  onChange={set('password')} required autoComplete="current-password"
                  onFocus={()=>setFocused('password')} onBlur={()=>setFocused('')}
                  style={{flex:1,background:'transparent',border:'none',outline:'none',color:'white',fontSize:'15px',padding:'13px 0',paddingRight:'40px'}}
                />
                <button type="button" onClick={()=>setShowPw(p=>!p)}
                  style={{position:'absolute',right:'12px',background:'none',border:'none',color:'rgba(255,255,255,.35)',cursor:'pointer',padding:'4px',display:'flex',alignItems:'center'}}>
                  {showPw
                    ? <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    : <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  }
                </button>
              </div>
            </div>

            {/* Submit */}
            <button type="submit" disabled={loading} style={{
              width:'100%',padding:'14px',
              background: loading ? 'rgba(99,102,241,.5)' : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
              color:'white',border:'none',borderRadius:'12px',
              fontSize:'15px',fontWeight:'700',cursor:loading?'not-allowed':'pointer',
              display:'flex',alignItems:'center',justifyContent:'center',gap:'9px',
              boxShadow: loading ? 'none' : '0 8px 30px rgba(99,102,241,.45)',
              transition:'all .15s',
            }}>
              {loading ? (
                <>
                  <svg width="17" height="17" fill="none" stroke="white" strokeWidth="2" viewBox="0 0 24 24" style={{animation:'spin .8s linear infinite'}}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                  Signing in...
                </>
              ) : (
                <>
                  <svg width="17" height="17" fill="none" stroke="white" strokeWidth="2" viewBox="0 0 24 24"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
                  Sign In
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p style={{textAlign:'center',marginTop:'20px',fontSize:'12px',color:'rgba(255,255,255,.2)'}}>
          Nancy Dashboard · Secure Access
        </p>
      </div>

      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
