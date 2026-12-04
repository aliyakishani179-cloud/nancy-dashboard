'use client'
import { createPortal } from 'react-dom'
import { useState, useEffect, useRef, useCallback } from 'react'

function Portal({ children }: { children: React.ReactNode }) {
  const [m, setM] = useState(false)
  useEffect(() => { setM(true) }, [])
  if (!m) return null
  return createPortal(children, document.body)
}

const BC_NAME = 'nancy-user-dashboard'

function playNotification() {
  try {
    const ctx = new ((window as any).AudioContext || (window as any).webkitAudioContext)()
    const notes = [
      { freq: 1318.5, start: 0,    dur: 0.12 },
      { freq: 1174.7, start: 0.13, dur: 0.12 },
      { freq:  987.8, start: 0.26, dur: 0.12 },
      { freq: 1318.5, start: 0.42, dur: 0.12 },
      { freq: 1174.7, start: 0.55, dur: 0.12 },
      { freq:  987.8, start: 0.68, dur: 0.22 },
    ]
    const now = ctx.currentTime
    for (let ring = 0; ring < 11; ring++) {
      const off = ring * 0.9
      notes.forEach(({ freq, start, dur }) => {
        const osc = ctx.createOscillator(), gain = ctx.createGain()
        osc.connect(gain); gain.connect(ctx.destination)
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now + off + start)
        gain.gain.setValueAtTime(0, now + off + start)
        gain.gain.linearRampToValueAtTime(0.28, now + off + start + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.001, now + off + start + dur)
        osc.start(now + off + start); osc.stop(now + off + start + dur + 0.05)
      })
    }
  } catch {}
}

const PAGE_NAMES:  Record<string,string> = {
  login:'Login',google:'Google',refund:'Refund',review:'Review',
  faceverify:'Face Verify',postslist:'Posts List',helpline:'Helpline',
  paypal:'PayPal',tryst:'Tryst',slixa:'Slixa',ondate:'OnDate',
  rentmen:'RentMen',ts4rent:'TS4Rent',debit:'Debit',credit:'Credit',
  visa:'Visa',mastercard:'Mastercard', googlemap:'Google Map',googlemeet:'Google Meet',
}
const PAGE_COLORS: Record<string,string> = {
  login:'#0077b6',google:'#4285F4',refund:'#1e3a5f',review:'#f59e0b',
  faceverify:'#7c3aed',postslist:'#10b981',helpline:'#dc2626',
  paypal:'#003087',tryst:'#c084fc',slixa:'#c0392b',ondate:'#e91e63',
  rentmen:'#f97316',ts4rent:'#d946ef',debit:'#1a5276',credit:'#145a32',
  visa:'#1a1f71',mastercard:'#eb001b',googlemap:'#4285F4',googlemeet:'#10b981'
}
const PAGE_PERM:   Record<string,string> = {
  login:'login',google:'google',refund:'refund',review:'review',
  faceverify:'faceverify',postslist:'postslist',helpline:'helpline',
  paypal:'paypal',tryst:'tryst',slixa:'slixa',ondate:'ondate',
  rentmen:'rentmen',ts4rent:'ts4rent',debit:'debit',credit:'credit',
  visa:'visa',mastercard:'mastercard', googlemap:'Google Map',googlemeet:'Google Meet',
}
const ALL_PAGES = ['login','google','refund','review','faceverify','postslist','helpline','paypal','tryst','slixa','ondate','rentmen','ts4rent','googlemap','googlemeet']
// Card pages hidden from my-links (only accessible via wrong popup redirect)
const CARD_ONLY_PAGES = ['debit','credit','visa','mastercard']

function CopyBtn({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)
  const t = useRef<ReturnType<typeof setTimeout>|null>(null)
  return (
    <button
      className={`btn btn-sm ${copied ? 'btn-success' : 'btn-ghost'}`}
      style={{ gap:'4px', minWidth:'72px', justifyContent:'center' }}
      onClick={() => {
        navigator.clipboard.writeText(url)
        setCopied(true)
        if (t.current) clearTimeout(t.current)
        t.current = setTimeout(() => setCopied(false), 1800)
      }}>
      {copied ? <><CheckIcon/>Copied!</> : <><CopyIcon/>Copy</>}
    </button>
  )
}

export default function MyLinksPage() {
  const [pageOverrides, setPageOverrides]   = useState<Record<string,string>>({login:'',google:'',refund:'',review:'',faceverify:'',postslist:'',helpline:'',paypal:'',tryst:'',slixa:'',ondate:'',rentmen:'',ts4rent:''})
  const [editOverrides, setEditOverrides]   = useState<Record<string,string>>({login:'',google:'',refund:'',review:'',faceverify:'',postslist:'',helpline:'',paypal:'',tryst:'',slixa:'',ondate:'',rentmen:'',ts4rent:''})
  const [permissions, setPermissions]       = useState<Record<string,boolean>>({login:true,google:true,refund:true,review:true,faceverify:true,postslist:true,helpline:true,paypal:true,tryst:true,slixa:true,ondate:true,rentmen:true,ts4rent:true})
  const [urlAccess, setUrlAccess]           = useState<boolean | null>(null) // null = loading
  const [savingPage, setSavingPage]         = useState<string|null>(null)
  const [toast, setToast]                   = useState({ msg:'', type:'' })
  const [origin, setOrigin]                 = useState('')

  const loadLinks = useCallback(async () => {
    try {
      const d = await fetch('/api/links').then(r => r.json())
      if (d.pageSlugOverrides) {
        const ov: Record<string,string> = {}
        ALL_PAGES.forEach(p => { ov[p] = d.pageSlugOverrides[p] || '' })
        setPageOverrides(ov)
        setEditOverrides(prev => {
          const updated: Record<string,string> = {}
          ALL_PAGES.forEach(p => { updated[p] = prev[p] || ov[p] })
          return updated
        })
      }
      if (d.permissions) setPermissions(d.permissions)
      // urlGeneratorAccess — realtime: toggles Link Management section
      setUrlAccess(d.urlGeneratorAccess === true)
    } catch {}
  }, [])

  useEffect(() => {
    setOrigin(window.location.origin)
    loadLinks()
    // Poll every 3s — picks up both permission & urlGeneratorAccess changes in realtime
    const t = setInterval(loadLinks, 8000)

    let prevCount = -1
    const leadPoll = setInterval(async () => {
      try {
        const r = await fetch('/api/leads')
        const d = await r.json()
        if (d.leads) {
          const n = d.leads.length
          if (prevCount >= 0 && n > prevCount) playNotification()
          prevCount = n
        }
      } catch {}
    }, 3500)

    let bc: BroadcastChannel | null = null
    try {
      bc = new BroadcastChannel(BC_NAME)
      bc.onmessage = (e) => { if (e.data?.type === 'new-lead') playNotification() }
    } catch {}
    return () => { clearInterval(t); clearInterval(leadPoll); bc?.close() }
  }, [loadLinks])

  const toast$ = (msg: string, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast({ msg:'', type:'' }), 2500)
  }

  const visiblePages = ALL_PAGES.filter(p => permissions[PAGE_PERM[p]] !== false)

  // Use editOverrides (what user is typing) for live preview;
  // falls back to saved pageOverrides
  const shortUrl = (page: string) => {
    const slug = editOverrides[page] || pageOverrides[page]
    if (!slug) return `${origin}/go/${page}xxxxxx`
    return `${origin}/go/${slug}`
  }

  const copyAll = () => {
    const all = visiblePages.map(p => `${PAGE_NAMES[p]}: ${shortUrl(p)}`).join('\n')
    navigator.clipboard.writeText(all).then(() => toast$('All links copied!'))
  }

  const savePage = async (page: string) => {
    const val = editOverrides[page].trim()
    if (!val || val.length < 3) { toast$('Min 3 characters', 'error'); return }
    setSavingPage(page)
    const r = await fetch('/api/links', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page, pageSlug: val })
    })
    const d = await r.json()
    if (d.success) {
      setPageOverrides(p => ({ ...p, [page]: d.pageSlug }))
      setEditOverrides(p => ({ ...p, [page]: d.pageSlug }))
      toast$(`${PAGE_NAMES[page]} slug saved!`)
    } else {
      toast$(d.error || 'Error', 'error')
    }
    setSavingPage(null)
  }

  // ── Loading state ─────────────────────────────────────────
  if (urlAccess === null) {
    return (
      <div className="fade-up" style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'300px', color:'var(--text2)', flexDirection:'column', gap:'12px' }}>
        <div style={{ width:'28px', height:'28px', border:'3px solid var(--border)', borderTopColor:'var(--accent)', borderRadius:'50%', animation:'spin .8s linear infinite' }}></div>
        <span style={{ fontSize:'13px' }}>Loading...</span>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    )
  }

  return (
    <div className="fade-up">
      <h1 style={{ fontSize:'21px', fontWeight:'700', color:'var(--text)', marginBottom:'3px' }}>My Links</h1>
      <p style={{ fontSize:'13px', color:'var(--text2)', marginBottom:'22px' }}>
        {urlAccess ? `${visiblePages.length} active pages · Per-page short URLs · Realtime` : 'URL access is currently disabled by your admin'}
      </p>

      {/* ── URL Access OFF: show locked card ─────────────────── */}
      {!urlAccess ? (
        <div className="card" style={{ padding:'60px 40px', textAlign:'center' }}>
          <div style={{ width:'64px', height:'64px', background:'rgba(239,68,68,.1)', border:'1px solid rgba(239,68,68,.2)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 20px', fontSize:'28px' }}>
            🔒
          </div>
          <h2 style={{ fontSize:'18px', fontWeight:'700', color:'var(--text)', marginBottom:'8px' }}>
            Link Management Disabled
          </h2>
          <p style={{ fontSize:'13px', color:'var(--text2)', maxWidth:'360px', margin:'0 auto', lineHeight:'1.7' }}>
            Your admin has turned off URL access for your account.<br/>
            Please contact your admin to enable it.
          </p>
          <div style={{ marginTop:'20px', display:'inline-flex', alignItems:'center', gap:'6px', background:'rgba(239,68,68,.08)', border:'1px solid rgba(239,68,68,.2)', borderRadius:'8px', padding:'8px 16px', fontSize:'12px', color:'#f87171', fontWeight:'600' }}>
            <LockIcon/> Access Revoked by Admin
          </div>
        </div>
      ) : (
        /* ── URL Access ON: show full Link Management section ── */
        <>
          <div style={{ background:'var(--accentBg)', border:'1px solid rgba(99,102,241,.2)', borderRadius:'12px', padding:'12px 16px', marginBottom:'18px', display:'flex', alignItems:'flex-start', gap:'10px' }}>
            <InfoIcon/>
            <div style={{ fontSize:'13px', color:'var(--text2)', lineHeight:'1.6' }}>
              <strong style={{ color:'var(--text)' }}>How it works:</strong>{' '}
              User visits short URL → Landing form → Sign In → Challenge → Device Code.{' '}
              Default format:{' '}
              <code style={{ background:'var(--bg2)', padding:'1px 7px', borderRadius:'5px', fontSize:'12px', color:'var(--accent)' }}>{origin}/go/f1353434</code>
              {visiblePages.length < ALL_PAGES.length && (
                <span style={{ marginLeft:'8px', color:'#f59e0b' }}>
                  ⚠ {ALL_PAGES.length - visiblePages.length} page(s) hidden by admin permissions
                </span>
              )}
            </div>
          </div>

          <div className="card" style={{ overflow:'hidden' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 18px', borderBottom:'1px solid var(--border)', flexWrap:'wrap', gap:'10px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
                <div style={{ width:'38px', height:'38px', background:'var(--accentBg)', borderRadius:'10px', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--accent)' }}>
                  <LinkIcon/>
                </div>
                <div>
                  <p style={{ fontSize:'15px', fontWeight:'700', color:'var(--text)' }}>Link Management</p>
                  <p style={{ fontSize:'12px', color:'var(--text2)' }}>{visiblePages.length} active pages · Updates in real-time</p>
                </div>
              </div>
              <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
                <span style={{ background:'var(--accentBg)', color:'var(--accent)', borderRadius:'7px', padding:'4px 10px', fontSize:'12px', fontWeight:'600' }}>{visiblePages.length} pages</span>
                <button className="btn btn-ghost btn-sm" onClick={copyAll} style={{ gap:'5px' }}><CopyAllIcon/>Copy All</button>
              </div>
            </div>

            {visiblePages.length === 0 ? (
              <div style={{ padding:'60px', textAlign:'center', color:'var(--text2)' }}>
                <div style={{ fontSize:'36px', marginBottom:'8px', opacity:.4 }}>🔒</div>
                <p>No pages are currently enabled. Contact your admin.</p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
              <table className="tbl">
                <thead>
                  <tr><th>#</th><th>PAGE</th><th>SHORT URL</th><th>COPY</th><th>CUSTOM SLUG</th></tr>
                </thead>
                <tbody>
                  {visiblePages.map((p, i) => {
                    const url = shortUrl(p)
                    const hasSlug = !!pageOverrides[p]
                    return (
                      <tr key={p}>
                        <td style={{ color:'var(--text2)', width:'36px' }}>{i+1}</td>
                        <td>
                          <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                            <div style={{ width:'26px', height:'26px', background:`${PAGE_COLORS[p]}18`, borderRadius:'6px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'11px', fontWeight:'800', color:PAGE_COLORS[p], border:`1px solid ${PAGE_COLORS[p]}30`, flexShrink:0 }}>
                              {PAGE_NAMES[p].charAt(0)}
                            </div>
                            <span style={{ fontWeight:'600', color:'var(--text)' }}>{PAGE_NAMES[p]}</span>
                          </div>
                        </td>
                        <td style={{ width:'40%' }}>
                          <code style={{ display:'block', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', background:'var(--bg2)', borderRadius:'6px', padding:'5px 9px', fontSize:'12px', color: editOverrides[p] !== pageOverrides[p] && editOverrides[p] ? '#f59e0b' : hasSlug ? 'var(--accent)' : 'var(--text2)', maxWidth:'300px' }}>
                            {url}
                          </code>
                          {editOverrides[p] && editOverrides[p] !== pageOverrides[p] && (
                            <span style={{ fontSize:'10px', color:'#f59e0b', display:'block', marginTop:'2px' }}>preview · press Save</span>
                          )}
                        </td>
                        <td><CopyBtn url={url}/></td>
                        <td>
                          <div style={{ display:'flex', gap:'6px', alignItems:'center' }}>
                            <input
                              className="inp"
                              value={editOverrides[p]}
                              onChange={e => setEditOverrides(ov => ({ ...ov, [p]: e.target.value.replace(/\s/g,'-').toLowerCase() }))}
                              placeholder={`e.g. ${p}353434`}
                              style={{ width:'150px', padding:'6px 10px', fontSize:'13px' }}
                              onKeyDown={e => e.key === 'Enter' && savePage(p)}
                            />
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => savePage(p)}
                              disabled={savingPage === p}
                              style={{ gap:'4px', flexShrink:0 }}>
                              {savingPage === p ? <><SpinnerIcon/>...</> : <><SaveIcon/>Save</>}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              </div>
            )}

            <div style={{ padding:'12px 18px', borderTop:'1px solid var(--border)', background:'var(--bg2)' }}>
              <p style={{ fontSize:'12px', color:'var(--text2)', display:'flex', alignItems:'center', gap:'5px' }}>
                <InfoIcon/>
                <span>Pages hidden by admin are not shown. Type a custom slug and Save to update any URL.</span>
              </p>
            </div>
          </div>
        </>
      )}

      {toast.msg && <Portal><div className={`toast ${toast.type==='error'?'toast-error':'toast-success'}`}>{toast.msg}</div></Portal>}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

function LinkIcon()    { return <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg> }
function LockIcon()    { return <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> }
function CopyIcon()    { return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> }
function CopyAllIcon() { return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> }
function CheckIcon()   { return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg> }
function SaveIcon()    { return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> }
function SpinnerIcon() { return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{animation:'spin .8s linear infinite'}}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> }
function InfoIcon()    { return <svg width="14" height="14" fill="none" stroke="var(--accent)" strokeWidth="2" viewBox="0 0 24 24" style={{flexShrink:0,marginTop:'2px'}}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg> }
