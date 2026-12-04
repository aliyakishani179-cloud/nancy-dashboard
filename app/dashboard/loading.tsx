export default function Loading() {
  return (
    <div className="fade-up" style={{padding:'20px 0'}}>
      <div style={{height:'28px',width:'180px',background:'var(--border)',borderRadius:'8px',marginBottom:'20px',animation:'pulse 1.2s ease infinite'}}/>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:'14px',marginBottom:'22px'}}>
        {[1,2,3,4].map(i=>(
          <div key={i} style={{background:'var(--card)',borderRadius:'12px',padding:'18px',border:'1px solid var(--border)',height:'88px',animation:'pulse 1.2s ease infinite',animationDelay:`${i*0.1}s`}}/>
        ))}
      </div>
      <div style={{background:'var(--card)',borderRadius:'12px',border:'1px solid var(--border)',overflow:'hidden'}}>
        <div style={{height:'54px',background:'var(--border)',animation:'pulse 1.2s ease infinite'}}/>
        {[1,2,3,4,5].map(i=>(
          <div key={i} style={{height:'48px',borderTop:'1px solid var(--border)',animation:'pulse 1.2s ease infinite',animationDelay:`${i*0.05}s`}}/>
        ))}
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
    </div>
  )
}
