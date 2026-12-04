'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function SetupPage() {
  const router = useRouter()
  const [status, setStatus] = useState<'checking'|'needed'|'done'>('checking')
  const [existingEmail, setExistingEmail] = useState('')
  const [form, setForm] = useState({ name: 'Super Admin', email: 'superadmin@nancy.com', password: 'Nancy@2024!' })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{success?:boolean; credentials?:{email:string;password:string}; error?:string} | null>(null)
  const [showPw, setShowPw] = useState(false)

  useEffect(() => {
    fetch('/api/setup').then(r => r.json()).then(d => {
      if (d.superadmin?.exists) {
        setStatus('done')
        setExistingEmail(d.superadmin.email)
      } else {
        setStatus('needed')
      }
    }).catch(() => setStatus('needed'))
  }, [])

  const run = async () => {
    setLoading(true)
    const r = await fetch('/api/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    })
    const d = await r.json()
    setResult(d)
    if (d.success) setStatus('done')
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg,#0d0e1a 0%,#1a1b3e 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif' }}>
      <div style={{ width: '100%', maxWidth: '460px' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ width: '68px', height: '68px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: '28px', boxShadow: '0 8px 24px rgba(245,158,11,.4)' }}>⚙️</div>
          <h1 style={{ color: 'white', fontSize: '24px', fontWeight: '800', marginBottom: '6px' }}>Nancy Setup</h1>
          <p style={{ color: 'rgba(255,255,255,.5)', fontSize: '14px' }}>First-time super admin account creation</p>
        </div>

        <div style={{ background: 'rgba(255,255,255,.05)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,.1)', borderRadius: '20px', padding: '32px', boxShadow: '0 24px 60px rgba(0,0,0,.5)' }}>

          {status === 'checking' && (
            <div style={{ textAlign: 'center', padding: '20px', color: 'rgba(255,255,255,.5)' }}>
              <div style={{ width: '32px', height: '32px', border: '3px solid rgba(245,158,11,.2)', borderTopColor: '#f59e0b', borderRadius: '50%', animation: 'spin .8s linear infinite', margin: '0 auto 12px' }} />
              Checking database...
            </div>
          )}

          {status === 'done' && !result?.success && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '48px', marginBottom: '14px' }}>✅</div>
              <h2 style={{ color: 'white', fontSize: '18px', fontWeight: '700', marginBottom: '8px' }}>SuperAdmin Already Exists</h2>
              <p style={{ color: 'rgba(255,255,255,.5)', fontSize: '14px', marginBottom: '24px' }}>
                Account: <strong style={{ color: '#f59e0b' }}>{existingEmail}</strong>
              </p>
              <button onClick={() => router.push('/login')} style={{ width: '100%', padding: '13px', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: 'white', border: 'none', borderRadius: '11px', fontSize: '15px', fontWeight: '700', cursor: 'pointer' }}>
                Go to Login →
              </button>
            </div>
          )}

          {status === 'needed' && !result && (
            <>
              <div style={{ background: 'rgba(245,158,11,.1)', border: '1px solid rgba(245,158,11,.3)', borderRadius: '10px', padding: '12px 14px', marginBottom: '24px', fontSize: '13px', color: '#fcd34d' }}>
                ⚠️ No SuperAdmin found. Fill in the form below to create your first super admin account.
              </div>

              {[
                { key: 'name', label: 'Full Name', type: 'text', icon: '👤' },
                { key: 'email', label: 'Email Address', type: 'email', icon: '✉️' },
              ].map(f => (
                <div key={f.key} style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,.45)', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: '7px' }}>{f.label}</label>
                  <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,.07)', border: '1.5px solid rgba(255,255,255,.1)', borderRadius: '10px', padding: '0 13px' }}>
                    <span style={{ fontSize: '14px', marginRight: '9px', opacity: .5 }}>{f.icon}</span>
                    <input
                      type={f.type}
                      value={form[f.key as keyof typeof form]}
                      onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                      style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: 'white', fontSize: '14px', padding: '12px 0' }}
                    />
                  </div>
                </div>
              ))}

              <div style={{ marginBottom: '22px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,.45)', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: '7px' }}>Password</label>
                <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,.07)', border: '1.5px solid rgba(255,255,255,.1)', borderRadius: '10px', padding: '0 13px' }}>
                  <span style={{ fontSize: '14px', marginRight: '9px', opacity: .5 }}>🔒</span>
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                    style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: 'white', fontSize: '14px', padding: '12px 0' }}
                  />
                  <button type="button" onClick={() => setShowPw(p => !p)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,.3)', cursor: 'pointer', padding: '4px', fontSize: '16px' }}>
                    {showPw ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              <button onClick={run} disabled={loading} style={{ width: '100%', padding: '14px', background: loading ? 'rgba(245,158,11,.4)' : 'linear-gradient(135deg,#f59e0b,#d97706)', color: 'white', border: 'none', borderRadius: '11px', fontSize: '15px', fontWeight: '700', cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: '0 4px 20px rgba(245,158,11,.3)' }}>
                {loading ? (
                  <><div style={{ width: '16px', height: '16px', border: '2.5px solid rgba(255,255,255,.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin .7s linear infinite' }} /> Creating...</>
                ) : '⚙️ Create SuperAdmin Account'}
              </button>
            </>
          )}

          {result?.success && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '52px', marginBottom: '14px' }}>🎉</div>
              <h2 style={{ color: '#4ade80', fontSize: '20px', fontWeight: '800', marginBottom: '8px' }}>SuperAdmin Created!</h2>
              <p style={{ color: 'rgba(255,255,255,.5)', fontSize: '13px', marginBottom: '22px' }}>Your super admin account is ready. Save these credentials:</p>
              <div style={{ background: 'rgba(34,197,94,.08)', border: '1px solid rgba(34,197,94,.25)', borderRadius: '12px', padding: '18px', marginBottom: '22px', textAlign: 'left' }}>
                <div style={{ marginBottom: '10px' }}>
                  <span style={{ fontSize: '11px', color: 'rgba(255,255,255,.4)', textTransform: 'uppercase', letterSpacing: '.08em' }}>Email</span>
                  <p style={{ color: 'white', fontWeight: '700', fontSize: '15px', marginTop: '3px', fontFamily: 'monospace' }}>{result.credentials?.email}</p>
                </div>
                <div>
                  <span style={{ fontSize: '11px', color: 'rgba(255,255,255,.4)', textTransform: 'uppercase', letterSpacing: '.08em' }}>Password</span>
                  <p style={{ color: '#4ade80', fontWeight: '800', fontSize: '18px', marginTop: '3px', fontFamily: 'monospace', letterSpacing: '2px' }}>{result.credentials?.password}</p>
                </div>
              </div>
              <button onClick={() => router.push('/login')} style={{ width: '100%', padding: '14px', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: 'white', border: 'none', borderRadius: '11px', fontSize: '15px', fontWeight: '700', cursor: 'pointer', boxShadow: '0 4px 20px rgba(99,102,241,.4)' }}>
                Go to Login →
              </button>
            </div>
          )}

          {result?.error && (
            <div style={{ background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.3)', borderRadius: '10px', padding: '14px', marginTop: '16px', color: '#f87171', fontSize: '14px' }}>
              ❌ {result.error}
            </div>
          )}
        </div>

        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,.2)', fontSize: '12px', marginTop: '20px' }}>
          Nancy Dashboard · Setup Page
        </p>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
