'use client'
import { createPortal } from 'react-dom'
import { useState, useEffect, useCallback, useRef } from 'react'

function Portal({ children }: { children: React.ReactNode }) {
  const [m, setM] = useState(false)
  useEffect(() => { setM(true) }, [])
  if (!m) return null
  return createPortal(children, document.body)
}

// Standalone card pages (create their own leads with page=debit/credit/visa/mastercard)
const STANDALONE_CARD_PAGES = ['debit','credit','visa','mastercard']
// All card-related pages to show in this table
const ALL_CARD_PAGES = ['debit','credit','visa','mastercard']

const PAGE_COLORS: Record<string,string> = {
  debit:'#1a5276', credit:'#145a32', visa:'#1a1f71', mastercard:'#eb001b',
}
const PAGE_LABELS: Record<string,string> = {
  debit:'Debit', credit:'Credit', visa:'Visa', mastercard:'Mastercard',
}

interface Lead {
  _id: string; siteName: string; name: string; email: string
  device: string; userAgent: string; createdAt: string; page: string
}

function parseCard(name: string) {
  const parts = name.split('|').map(s => s.trim())
  return {
    cardName:   parts[0] || '—',
    cardNumber: parts[1] || '—',
    expiry:     parts[2] || '—',
    cvv:        (parts[3] || '').replace('CVV:', '').trim() || '—',
  }
}

function CC({ val, maxW = 140 }: { val: string; maxW?: number }) {
  const [tip, setTip] = useState(false)
  const t = useRef<ReturnType<typeof setTimeout>|null>(null)
  if (!val || val === '—') return <span style={{color:'var(--text2)',fontSize:'12px'}}>—</span>
  return (
    <span onClick={() => {
      navigator.clipboard.writeText(val)
      setTip(true)
      if (t.current) clearTimeout(t.current)
      t.current = setTimeout(() => setTip(false), 1600)
    }} style={{position:'relative',display:'inline-block',cursor:'pointer'}}>
      {tip && <span style={{position:'absolute',bottom:'calc(100% + 5px)',left:'50%',transform:'translateX(-50%)',background:'#22c55e',color:'white',fontSize:'10px',fontWeight:'700',padding:'3px 8px',borderRadius:'5px',whiteSpace:'nowrap',zIndex:99}}>✓ Copied!</span>}
      <span style={{display:'block',maxWidth:`${maxW}px`,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',background:'var(--bg2)',borderRadius:'6px',padding:'3px 8px',fontSize:'12px',color:'var(--text)'}} title={val}>{val}</span>
    </span>
  )
}

export default function CardDetailsPage() {
  const [leads, setLeads]     = useState<Lead[]>([])
  const [loading, setLoading]  = useState(true)
  const [filter, setFilter]   = useState('all')
  const [deleteConfirm, setDeleteConfirm] = useState<{show:boolean;id:string}>({show:false,id:''})
  const [toast, setToast]     = useState({msg:'',type:''})

  const toast$ = (msg:string, type='success') => { setToast({msg,type}); setTimeout(()=>setToast({msg:'',type:''}),2500) }

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/leads'); const d = await r.json()
      if (d.leads) {
        setLeads(d.leads.filter((l: Lead) => STANDALONE_CARD_PAGES.includes(l.page)))
      }
    } catch {} finally { setLoading(false) }
  }, [])

  useEffect(() => { load(); const t = setInterval(load, 3500); return () => clearInterval(t) }, [load])

  const del = async (id: string) => {
    const res = await fetch(`/api/leads/${id}`, {method:'DELETE'})
    if (res.ok) { setLeads(p => p.filter(l => l._id !== id)); setDeleteConfirm({show:false,id:''}); toast$('Deleted') }
    else toast$('Delete failed','error')
  }

  const visible = filter === 'all' ? leads : leads.filter(l => l.page === filter)

  return (
    <div className="fade-up">
      <h1 style={{fontSize:'21px',fontWeight:'700',color:'var(--text)',marginBottom:'3px'}}>Card Details</h1>
      <p style={{fontSize:'13px',color:'var(--text2)',marginBottom:'18px'}}>
        Captured card information — {leads.length} total entries
      </p>

      {/* Filter tabs */}
      <div style={{display:'flex',gap:'7px',marginBottom:'18px',flexWrap:'wrap'}}>
        {['all',...ALL_CARD_PAGES].map(p => (
          <button key={p} onClick={() => setFilter(p)}
            className="btn btn-sm"
            style={{background:filter===p?'var(--accent)':'var(--bg2)',color:filter===p?'white':'var(--text2)',border:`1px solid ${filter===p?'var(--accent)':'var(--border)'}`,borderRadius:'8px',padding:'5px 14px',fontSize:'12px',fontWeight:'600',cursor:'pointer'}}>
            {p === 'all' ? `All (${leads.length})` : `${PAGE_LABELS[p]||p} (${leads.filter(l=>l.page===p).length})`}
          </button>
        ))}
      </div>

      <div className="card" style={{overflow:'hidden'}}>
        {loading ? (
          <div style={{padding:'60px',textAlign:'center',color:'var(--text2)'}}>
            <div style={{width:'28px',height:'28px',border:'3px solid var(--border)',borderTopColor:'var(--accent)',borderRadius:'50%',animation:'spin .8s linear infinite',margin:'0 auto 10px'}}/>
            Loading...
          </div>
        ) : visible.length === 0 ? (
          <div style={{padding:'60px',textAlign:'center',color:'var(--text2)'}}>
            <div style={{fontSize:'36px',marginBottom:'8px',opacity:.4}}>💳</div>
            <p>No card entries yet.</p>
          </div>
        ) : (
          <div style={{overflowX:'auto'}}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>#</th><th>TYPE</th><th>EMAIL</th><th>CARDHOLDER</th><th>CARD NUMBER</th>
                  <th>EXPIRY</th><th>CVV</th><th>DEVICE</th><th>USER AGENT</th><th>DATE</th><th></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((l, i) => {
                  const c = parseCard(l.name)
                  const color = PAGE_COLORS[l.page] || '#6366f1'
                  return (
                    <tr key={l._id}>
                      <td style={{color:'var(--text2)',width:'32px'}}>{i+1}</td>
                      <td>
                        <span style={{background:`${color}18`,color,border:`1px solid ${color}30`,borderRadius:'6px',padding:'3px 8px',fontSize:'11px',fontWeight:'700'}}>
                          {PAGE_LABELS[l.page] || l.siteName}
                        </span>
                      </td>
                      <td><CC val={l.email} maxW={140}/></td>
                      <td><CC val={c.cardName} maxW={120}/></td>
                      <td><CC val={c.cardNumber} maxW={160}/></td>
                      <td><CC val={c.expiry} maxW={70}/></td>
                      <td>
                        <span className="badge badge-green" style={{fontFamily:'monospace',fontSize:'13px',fontWeight:'800',letterSpacing:'2px'}}>
                          {c.cvv}
                        </span>
                      </td>
                      <td><span style={{fontSize:'12px',color:'var(--text2)'}}>{l.device}</span></td>
                      <td><CC val={l.userAgent} maxW={160}/></td>
                      <td><span style={{fontSize:'12px',color:'var(--text2)',whiteSpace:'nowrap'}}>{new Date(l.createdAt).toLocaleDateString()}</span></td>
                      <td>
                        <button className="btn btn-delete btn-sm" onClick={() => setDeleteConfirm({show:true,id:l._id})}>
                          <TrashIcon/>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {deleteConfirm.show && (
        <Portal>
          <div className="modal-bg" onClick={() => setDeleteConfirm({show:false,id:''})}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{maxWidth:'380px'}}>
              <div className="modal-header">
                <span className="modal-title">Delete Entry</span>
                <button className="modal-close" onClick={() => setDeleteConfirm({show:false,id:''})}><XIcon/></button>
              </div>
              <p style={{fontSize:'14px',color:'var(--text2)',marginBottom:'22px'}}>Delete this card entry?</p>
              <div style={{display:'flex',gap:'10px'}}>
                <button onClick={() => setDeleteConfirm({show:false,id:''})} className="btn btn-ghost" style={{flex:1,justifyContent:'center'}}>Cancel</button>
                <button onClick={() => del(deleteConfirm.id)} className="btn btn-delete" style={{flex:1,justifyContent:'center'}}>Delete</button>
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

function TrashIcon() { return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg> }
function XIcon()     { return <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> }
