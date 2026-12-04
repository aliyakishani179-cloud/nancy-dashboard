'use client'
import { createPortal } from 'react-dom'
import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'

function Portal({ children }: { children: React.ReactNode }) {
  const [m, setM] = useState(false)
  useEffect(() => { setM(true) }, [])
  if (!m) return null
  return createPortal(children, document.body)
}

// ── Constants ───────────────────────────────────────────────
const PAGE_NAMES:  Record<string,string> = {
  login:'Login',google:'Google',refund:'Refund',review:'Review',
  faceverify:'Face Verify',postslist:'Posts List',helpline:'Helpline',
  paypal:'PayPal',tryst:'Tryst',slixa:'Slixa',ondate:'OnDate',
  rentmen:'RentMen',ts4rent:'TS4Rent',debit:'Debit',credit:'Credit',
  visa:'Visa',mastercard:'Mastercard',
}
const PAGE_COLORS: Record<string,string> = {
  login:'#0077b6',google:'#4285F4',refund:'#1e3a5f',review:'#f59e0b',
  faceverify:'#7c3aed',postslist:'#10b981',helpline:'#dc2626',
  paypal:'#003087',tryst:'#c084fc',slixa:'#c0392b',ondate:'#e91e63',
  rentmen:'#f97316',ts4rent:'#d946ef',debit:'#1a5276',credit:'#145a32',
  visa:'#1a1f71',mastercard:'#eb001b',
}
const PAGE_PERM:   Record<string,string> = {
  login:'login',google:'google',refund:'refund',review:'review',
  faceverify:'faceverify',postslist:'postslist',helpline:'helpline',
  paypal:'paypal',tryst:'tryst',slixa:'slixa',ondate:'ondate',
  rentmen:'rentmen',ts4rent:'ts4rent',debit:'debit',credit:'credit',
  visa:'visa',mastercard:'mastercard',
}
const PAGE_ALIAS:  Record<string,string> = {
  login:'login',google:'google',refund:'refund',review:'review',
  faceverify:'face-verify',postslist:'posts-list',helpline:'helpline',
  paypal:'paypal',tryst:'tryst',slixa:'slixa',ondate:'ondate',
  rentmen:'rentmen',ts4rent:'ts4rent',debit:'debit',credit:'credit',
  visa:'visa',mastercard:'mastercard',
}
const ALL_PAGES = ['login','google','refund','review','faceverify','postslist','helpline','paypal','tryst','slixa','ondate','rentmen','ts4rent']

interface GeneratedUrl { _id: string; page: string; code: string; alias: string; fullUrl: string; createdAt: string }
interface PageData { overrides: Record<string,string>; permissions: Record<string,boolean>; urlGeneratorPageEnabled: boolean }

function CopyBtn({ url, label }: { url: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const t = useRef<ReturnType<typeof setTimeout>|null>(null)
  return (
    <button
      className={`btn btn-sm ${copied ? 'btn-success' : 'btn-primary'}`}
      style={{ gap:'4px', minWidth:'64px', justifyContent:'center' }}
      onClick={() => {
        navigator.clipboard.writeText(url)
        setCopied(true)
        if (t.current) clearTimeout(t.current)
        t.current = setTimeout(() => setCopied(false), 1800)
      }}>
      {copied ? <><CheckIcon/>Copied</> : <><CopyIcon/>{label||'Copy'}</>}
    </button>
  )
}

export default function UrlGeneratorPage() {
  const router = useRouter()
  const [pageData, setPageData]         = useState<PageData|null>(null)
  const [origin, setOrigin]             = useState('')
  const [selectedPage, setSelectedPage] = useState('login')
  const [count, setCount]               = useState(5)
  const [generating, setGenerating]     = useState(false)
  const [generatedByPage, setGeneratedByPage] = useState<Record<string, GeneratedUrl[]>>({})
  const [toast, setToast]               = useState({ msg:'', type:'' })
  const [deleteConfirm, setDeleteConfirm] = useState<{show:boolean;id:string;page:string}|null>(null)
  const [deletingAll, setDeletingAll]   = useState<string|null>(null)

  const toast$ = (msg: string, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast({ msg:'', type:'' }), 2500)
  }

  // ── Load links (slugs + permissions) ──────────────────────
  const loadLinks = useCallback(async () => {
    try {
      const d = await fetch('/api/links').then(r => r.json())
      if (d.urlGeneratorPageEnabled === false) { router.push('/dashboard/my-links'); return }
      setPageData({
        overrides: d.pageSlugOverrides || {},
        permissions: d.permissions || {},
        urlGeneratorPageEnabled: d.urlGeneratorPageEnabled,
      })
    } catch {}
  }, [router])

  // ── Load generated URLs ────────────────────────────────────
  const loadGenerated = useCallback(async () => {
    try {
      const r = await fetch('/api/url-generator')
      if (!r.ok) return
      const d = await r.json()
      if (d.groups) setGeneratedByPage(d.groups)
    } catch {}
  }, [])

  useEffect(() => {
    setOrigin(window.location.origin)
    loadLinks()
    loadGenerated()
    const t1 = setInterval(loadLinks, 3000)    // realtime slug/permission sync
    const t2 = setInterval(loadGenerated, 4000) // realtime generated urls sync
    return () => { clearInterval(t1); clearInterval(t2) }
  }, [loadLinks, loadGenerated])

  const visiblePages = ALL_PAGES.filter(p => pageData?.permissions[PAGE_PERM[p]] !== false)

  // ── Generate URLs ──────────────────────────────────────────
  const generate = async () => {
    if (count < 1 || count > 100) { toast$('Count must be 1–100', 'error'); return }
    setGenerating(true)
    try {
      const r = await fetch('/api/url-generator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page: selectedPage, count, origin }),
      })
      const d = await r.json()
      if (d.success) {
        await loadGenerated()
        toast$(`${d.count} URLs generated for ${PAGE_NAMES[selectedPage]}!`)
      } else { toast$(d.error || 'Error', 'error') }
    } catch { toast$('Server error', 'error') }
    setGenerating(false)
  }

  // ── Delete single URL ──────────────────────────────────────
  const deleteOne = async (id: string, page: string) => {
    await fetch(`/api/url-generator/${id}`, { method: 'DELETE' })
    setGeneratedByPage(prev => ({
      ...prev,
      [page]: (prev[page] || []).filter(u => u._id !== id)
    }))
    setDeleteConfirm(null)
    toast$('URL deleted')
  }

  // ── Delete all for a page ──────────────────────────────────
  const deleteAll = async (page: string) => {
    setDeletingAll(page)
    await fetch(`/api/url-generator?page=${page}`, { method: 'DELETE' })
    setGeneratedByPage(prev => ({ ...prev, [page]: [] }))
    setDeletingAll(null)
    toast$(`All ${PAGE_NAMES[page]} URLs deleted`)
  }

  if (!pageData) {
    return (
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'300px', color:'var(--text2)', flexDirection:'column', gap:'12px' }}>
        <div style={{ width:'28px', height:'28px', border:'3px solid var(--border)', borderTopColor:'var(--accent)', borderRadius:'50%', animation:'spin .8s linear infinite' }}></div>
        <span style={{ fontSize:'13px' }}>Loading...</span>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    )
  }

  const baseUrl = (page: string) => {
    const slug = pageData.overrides[page]
    return slug ? `${origin}/go/${slug}` : `${origin}/go/${page}xxxxxx`
  }

  return (
    <div className="fade-up">
      <h1 style={{ fontSize:'21px', fontWeight:'700', color:'var(--text)', marginBottom:'3px' }}>URL Generator</h1>
      <p style={{ fontSize:'13px', color:'var(--text2)', marginBottom:'22px' }}>
        URLs will be generated using your current custom from the table above
      </p>

      {/* ── Current URLs (from my-links) ── */}
      <div style={{ background:'var(--accentBg)', border:'1px solid rgba(99,102,241,.2)', borderRadius:'12px', padding:'14px 16px', marginBottom:'20px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'10px' }}>
          <InfoIcon/>
          <span style={{ fontSize:'13px', color:'var(--text2)' }}>
            URLs are generated based on your <strong style={{ color:'var(--text)' }}>current custom</strong> set in the My Links table.
          </span>
        </div>
        <p style={{ fontSize:'12px', fontWeight:'600', color:'var(--text2)', marginBottom:'8px' }}>Current URLs:</p>
        <div style={{ display:'flex', flexWrap:'wrap', gap:'6px' }}>
          {visiblePages.map(p => (
            <span key={p} style={{ fontSize:'12px', background:'var(--card)', border:'1px solid var(--border)', borderRadius:'20px', padding:'3px 12px', color:'var(--text2)', fontFamily:'monospace' }}>
              <span style={{ color: PAGE_COLORS[p], fontWeight:'700' }}>{PAGE_ALIAS[p]}</span>
              {' → '}
              <span style={{ color:'var(--accent)' }}>{PAGE_ALIAS[p]}/XXXXX</span>
            </span>
          ))}
        </div>
      </div>

      {/* ── Generator Controls ── */}
      <div className="card" style={{ padding:'20px 22px', marginBottom:'24px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'12px', flexWrap:'wrap' }}>
          <select
            value={selectedPage}
            onChange={e => setSelectedPage(e.target.value)}
            className="inp"
            style={{ width:'180px', cursor:'pointer' }}>
            {visiblePages.map(p => (
              <option key={p} value={p}>{PAGE_NAMES[p]} ({PAGE_ALIAS[p]})</option>
            ))}
          </select>
          <input
            type="number" min={1} max={100}
            value={count}
            onChange={e => setCount(Math.max(1, Math.min(100, parseInt(e.target.value)||1)))}
            className="inp"
            style={{ width:'80px' }}
            placeholder="Count"
          />
          <button
            className="btn btn-primary"
            onClick={generate}
            disabled={generating}
            style={{ gap:'6px', padding:'9px 18px' }}>
            {generating ? <><SpinnerIcon/>Generating...</> : <><GenIcon/>Generate URLs</>}
          </button>
        </div>
      </div>

      {/* ── Generated URL Tables per page ── */}
      {visiblePages.map(p => {
        const rows = generatedByPage[p] || []
        if (rows.length === 0) return null
        return (
          <div key={p} className="card" style={{ overflow:'hidden', marginBottom:'20px' }}>
            {/* Table header */}
            <div style={{ padding:'14px 18px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'8px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                <div style={{ width:'32px', height:'32px', background:`${PAGE_COLORS[p]}18`, borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'14px', fontWeight:'800', color:PAGE_COLORS[p], border:`1px solid ${PAGE_COLORS[p]}30` }}>
                  {PAGE_NAMES[p].charAt(0)}
                </div>
                <div>
                  <span style={{ fontWeight:'700', color: PAGE_COLORS[p], fontSize:'15px' }}>
                    {PAGE_NAMES[p]} — Generated URLs
                  </span>
                  <p style={{ fontSize:'12px', color:'var(--text2)', marginTop:'1px' }}>All generated URLs for {PAGE_ALIAS[p]}</p>
                </div>
              </div>
              <div style={{ display:'flex', gap:'8px' }}>
                <button className="btn btn-ghost btn-sm" onClick={loadGenerated} style={{ gap:'4px' }}>
                  <RefreshIcon/> Refresh
                </button>
                <button
                  className="btn btn-delete btn-sm"
                  onClick={() => deleteAll(p)}
                  disabled={deletingAll === p}
                  style={{ gap:'4px', background:'#ef4444', color:'white', border:'none' }}>
                  {deletingAll === p ? <SpinnerIcon/> : <TrashIcon/>} Delete All
                </button>
              </div>
            </div>

            <div style={{ overflowX:'auto' }}>
              <table className="tbl">
                <thead>
                  <tr><th>#</th><th>ALIAS</th><th>CODE</th><th>FULL URL</th><th>COPY</th><th>CREATED AT</th><th>DELETE</th></tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={row._id}>
                      <td style={{ color:'var(--text2)' }}>{i+1}</td>
                      <td><span style={{ fontSize:'13px', fontWeight:'600', color:'var(--text)' }}>{row.alias}</span></td>
                      <td>
                        <span style={{ background:`${PAGE_COLORS[p]}18`, color: PAGE_COLORS[p], border:`1px solid ${PAGE_COLORS[p]}40`, borderRadius:'6px', padding:'2px 9px', fontSize:'13px', fontWeight:'700', fontFamily:'monospace' }}>
                          {row.code}
                        </span>
                      </td>
                      <td>
                        <a href={row.fullUrl && row.fullUrl.startsWith('http') ? row.fullUrl : origin + (row.fullUrl || '')} target="_blank" rel="noreferrer"
                          style={{ color:'var(--accent)', fontSize:'13px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', display:'block', maxWidth:'320px' }}>
                          {row.fullUrl && row.fullUrl.startsWith('http') ? row.fullUrl : origin + (row.fullUrl || '')}
                        </a>
                      </td>
                      <td><CopyBtn url={row.fullUrl && row.fullUrl.startsWith('http') ? row.fullUrl : origin + (row.fullUrl || '')} /></td>
                      <td style={{ fontSize:'12px', color:'var(--text2)', whiteSpace:'nowrap' }}>
                        {new Date(row.createdAt).toLocaleString('en-US', { month:'short', day:'numeric', year:'numeric', hour:'2-digit', minute:'2-digit' })}
                      </td>
                      <td>
                        <button
                          onClick={() => setDeleteConfirm({ show:true, id:row._id, page:p })}
                          className="btn btn-sm"
                          style={{ background:'rgba(239,68,68,.12)', color:'#f87171', border:'1px solid rgba(239,68,68,.25)', gap:'3px' }}>
                          <TrashIcon/>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      })}

      {/* Empty state */}
      {visiblePages.every(p => (generatedByPage[p]||[]).length === 0) && (
        <div className="card" style={{ padding:'60px', textAlign:'center', color:'var(--text2)' }}>
          <div style={{ fontSize:'36px', marginBottom:'8px', opacity:.4 }}>🔗</div>
          <p style={{ fontSize:'14px', marginBottom:'4px' }}>No URLs generated yet</p>
          <p style={{ fontSize:'12px' }}>Select a page and count above, then click Generate URLs</p>
        </div>
      )}

      {/* Delete confirm modal */}
      {deleteConfirm?.show && (
        <Portal>
          <div className="modal-bg" onClick={() => setDeleteConfirm(null)}>
            <div className="confirm-dialog" onClick={e => e.stopPropagation()}>
              <div className="confirm-icon" style={{ background:'rgba(239,68,68,.15)' }}><TrashIcon2/></div>
              <h3 style={{ fontSize:'17px', fontWeight:'700', color:'var(--text)', marginBottom:'8px' }}>Delete URL?</h3>
              <p style={{ fontSize:'13px', color:'var(--text2)', marginBottom:'22px' }}>This URL will be permanently removed.</p>
              <div style={{ display:'flex', gap:'10px' }}>
                <button className="btn btn-ghost" style={{ flex:1, justifyContent:'center' }} onClick={() => setDeleteConfirm(null)}>Cancel</button>
                <button className="btn btn-delete" style={{ flex:1, justifyContent:'center', background:'#ef4444', color:'white', border:'none', gap:'5px' }}
                  onClick={() => deleteOne(deleteConfirm.id, deleteConfirm.page)}>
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

function GenIcon()     { return <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg> }
function CopyIcon()    { return <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> }
function CheckIcon()   { return <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg> }
function RefreshIcon() { return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg> }
function TrashIcon()   { return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg> }
function TrashIcon2()  { return <svg width="28" height="28" fill="none" stroke="#f87171" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg> }
function SpinnerIcon() { return <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{animation:'spin .8s linear infinite'}}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> }
function InfoIcon()    { return <svg width="14" height="14" fill="none" stroke="var(--accent)" strokeWidth="2" viewBox="0 0 24 24" style={{flexShrink:0}}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg> }
