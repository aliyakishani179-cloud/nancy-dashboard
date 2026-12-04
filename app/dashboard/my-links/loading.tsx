export default function Loading() {
  return (
    <div style={{padding:'40px 0',textAlign:'center'}}>
      <div style={{width:'28px',height:'28px',border:'3px solid var(--border)',borderTopColor:'var(--accent)',borderRadius:'50%',animation:'spin .7s linear infinite',margin:'0 auto'}}/>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
