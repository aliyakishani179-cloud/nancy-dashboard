'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function NotFound() {
  const router = useRouter()
  useEffect(() => { router.push('/login') }, [router])
  return (
    <div style={{minHeight:'100vh',background:'#0d0e1a',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'20px'}}>
      <div style={{width:'72px',height:'72px',background:'linear-gradient(135deg,#6366f1,#8b5cf6)',borderRadius:'20px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'30px',fontWeight:'900',color:'white',marginBottom:'24px'}}>N</div>
      <h2 style={{fontSize:'20px',fontWeight:'700',color:'white',marginBottom:'8px'}}>Redirecting...</h2>
      <button onClick={()=>router.push('/login')} style={{background:'#6366f1',color:'white',border:'none',borderRadius:'9px',padding:'10px 24px',fontSize:'14px',fontWeight:'600',cursor:'pointer'}}>Go to Login</button>
    </div>
  )
}
