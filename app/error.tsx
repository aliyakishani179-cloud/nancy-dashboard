'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter()
  useEffect(() => { console.error(error) }, [error])
  return (
    <div style={{
      minHeight:'100vh', background:'#0a0b14',
      display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
      padding:'20px', fontFamily:'-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif'
    }}>
      <div style={{
        background:'rgba(239,68,68,.1)', border:'1px solid rgba(239,68,68,.25)',
        borderRadius:'18px', padding:'32px', maxWidth:'440px', width:'100%', textAlign:'center'
      }}>
        <div style={{fontSize:'40px',marginBottom:'16px'}}>⚠️</div>
        <h2 style={{fontSize:'19px',fontWeight:'700',color:'white',marginBottom:'8px'}}>Something went wrong</h2>
        <p style={{fontSize:'13px',color:'rgba(255,255,255,.4)',marginBottom:'24px'}}>{error.message || 'An unexpected error occurred.'}</p>
        <div style={{display:'flex',gap:'10px',justifyContent:'center'}}>
          <button onClick={reset} style={{padding:'10px 22px',borderRadius:'9px',background:'rgba(99,102,241,.2)',color:'#818cf8',border:'1px solid rgba(99,102,241,.3)',cursor:'pointer',fontSize:'13px',fontWeight:'600'}}>
            Try again
          </button>
          <button onClick={() => router.push('/login')} style={{padding:'10px 22px',borderRadius:'9px',background:'linear-gradient(135deg,#6366f1,#8b5cf6)',color:'white',border:'none',cursor:'pointer',fontSize:'13px',fontWeight:'700'}}>
            Go to Login
          </button>
        </div>
      </div>
    </div>
  )
}
