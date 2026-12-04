'use client'
import { createPortal } from 'react-dom'
import { useState, useEffect, useCallback, useRef } from 'react'

const BC_NAME = 'nancy-user-dashboard'

function Portal({ children }: { children: React.ReactNode }) {
  const [m, setM] = useState(false)
  useEffect(() => { setM(true) }, [])
  if (!m) return null
  return createPortal(children, document.body)
}


interface ClickDetail {
  device: string; deviceModel: string; country: string; state: string
  city: string; ip: string; userAgent: string; createdAt: string
}
interface ClickRow {
  siteName: string; landingUrl: string
  total: number; mobile: number; desktop: number; tablet: number
  details: ClickDetail[]
}

// iPhone-style ringtone using Web Audio API
function playIphoneRingtone() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    const now = ctx.currentTime
    const notes = [
      { freq: 1318.5, start: 0,    dur: 0.12 },
      { freq: 1174.7, start: 0.13, dur: 0.12 },
      { freq: 987.8,  start: 0.26, dur: 0.12 },
      { freq: 1318.5, start: 0.42, dur: 0.12 },
      { freq: 1174.7, start: 0.55, dur: 0.12 },
      { freq: 987.8,  start: 0.68, dur: 0.18 },
    ]
    notes.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain); gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + start)
      gain.gain.setValueAtTime(0, now + start)
      gain.gain.linearRampToValueAtTime(0.3, now + start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur)
      osc.start(now + start); osc.stop(now + start + dur + 0.05)
    })
  } catch (_) {}
}

export default function ClickDetailsPage() {
  const [clicks, setClicks] = useState<ClickRow[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState({ msg: '', type: '' })
  const [resetConfirm, setResetConfirm] = useState(false)
  const [viewDetails, setViewDetails] = useState<ClickRow | null>(null)
  const prevTotalRef = useRef<number>(-1)
  const firstLoadRef = useRef(true)

  const toast$ = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast({ msg: '', type: '' }), 2800) }

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/clicks')
      const d = await r.json()
      if (d.clicks) {
        const newTotal = d.clicks.reduce((s: number, c: ClickRow) => s + c.total, 0)
        if (!firstLoadRef.current && prevTotalRef.current >= 0 && newTotal > prevTotalRef.current) {
          playIphoneRingtone()
        }
        prevTotalRef.current = newTotal
        firstLoadRef.current = false
        setClicks(d.clicks)
      }
    } catch (e) { console.error(e) } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 4000)
    // Listen for new-lead events from dashboard → play ringtone
    let bc: BroadcastChannel | null = null
    try {
      bc = new BroadcastChannel(BC_NAME)
      bc.onmessage = (e) => {
        if (e.data?.type === 'new-lead') playIphoneRingtone()
      }
    } catch {}
    return () => { clearInterval(t); bc?.close() }
  }, [load])

  const reset = async () => {
    await fetch('/api/clicks', { method: 'DELETE' })
    setClicks([])
    setResetConfirm(false)
    prevTotalRef.current = 0
    // Broadcast to dashboard page so it can also react if needed
    try { new BroadcastChannel(BC_NAME).postMessage({ type: 'click-reset' }) } catch {}
    toast$('All click data reset')
  }

  const total = clicks.reduce((s, c) => s + c.total, 0)
  const totalMobile = clicks.reduce((s, c) => s + c.mobile, 0)
  const totalDesktop = clicks.reduce((s, c) => s + c.desktop, 0)
  const totalTablet = clicks.reduce((s, c) => s + c.tablet, 0)

  return (
    <div className="fade-up">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
        <h1 style={{ fontSize: '21px', fontWeight: '700', color: 'var(--text)' }}>Click Details</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 6px #22c55e', display: 'inline-block' }} />
          <span style={{ fontSize: '12px', color: 'var(--text2)' }}>Live</span>
        </div>
      </div>
      <p style={{ fontSize: '13px', color: 'var(--text2)', marginBottom: '22px' }}>{clicks.length} links tracked · Auto-refresh every 4s</p>

      {/* Summary stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '14px', marginBottom: '20px' }}>
        {[
          { label: 'TOTAL CLICKS', val: total, color: '#6366f1', icon: <ChartIcon /> },
          { label: 'MOBILE', val: totalMobile, color: '#ef4444', icon: <MobileIcon /> },
          { label: 'DESKTOP', val: totalDesktop, color: '#3b82f6', icon: <DesktopIcon /> },
          { label: 'TABLET', val: totalTablet, color: '#22c55e', icon: <TabletIcon /> },
        ].map(s => (
          <div key={s.label} className="stat-card" style={{ padding: '16px 18px' }}>
            <div>
              <p style={{ fontSize: '10px', fontWeight: '700', letterSpacing: '.07em', color: 'var(--text2)', marginBottom: '8px' }}>{s.label}</p>
              <p style={{ fontSize: '30px', fontWeight: '800', color: 'var(--text)', lineHeight: 1 }}>{s.val}</p>
            </div>
            <div className="stat-icon" style={{ background: `${s.color}20`, color: s.color, width: '38px', height: '38px', fontSize: '16px' }}>{s.icon}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '38px', height: '38px', background: 'var(--accentBg)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}>
              <ChartIcon />
            </div>
            <div>
              <p style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text)' }}>Analytics Overview</p>
              <p style={{ fontSize: '12px', color: 'var(--text2)' }}>Grouped by site & landing URL · Click "View" for details</p>
            </div>
          </div>
          <button onClick={() => setResetConfirm(true)} className="btn btn-delete btn-sm" style={{ gap: '5px' }}>
            <ResetIcon /> Reset All
          </button>
        </div>

        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text2)' }}>
            <div style={{ width: '28px', height: '28px', border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin .8s linear infinite', margin: '0 auto 10px' }} />
            Loading...
          </div>
        ) : clicks.length === 0 ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text2)' }}>
            <div style={{ fontSize: '36px', marginBottom: '8px', opacity: .4 }}>📊</div>
            <p>No click data yet. Share your links to start tracking.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>#</th><th>SITE</th><th>LANDING URL</th><th>TOTAL</th>
                  <th>MOBILE</th><th>DESKTOP</th><th>TABLET</th><th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {clicks.map((c, i) => (
                  <tr key={i}>
                    <td style={{ color: 'var(--text2)' }}>{i + 1}</td>
                    <td><span className="badge badge-purple">{c.siteName}</span></td>
                    <td>
                      <span style={{ background: 'var(--bg2)', borderRadius: '6px', padding: '3px 8px', fontSize: '11px', fontFamily: 'monospace', color: 'var(--text2)', display: 'block', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c.landingUrl || '—'}
                      </span>
                    </td>
                    <td><span style={{ fontWeight: '800', fontSize: '16px', color: 'var(--text)' }}>{c.total}</span></td>
                    <td><span className="count-circle" style={{ background: 'rgba(239,68,68,.15)', color: '#f87171' }}>{c.mobile}</span></td>
                    <td><span className="count-circle" style={{ background: 'rgba(99,102,241,.15)', color: '#818cf8' }}>{c.desktop}</span></td>
                    <td><span className="count-circle" style={{ background: 'rgba(34,197,94,.15)', color: '#4ade80' }}>{c.tablet}</span></td>
                    <td>
                      <button onClick={() => setViewDetails(c)} className="btn btn-primary btn-sm" style={{ gap: '4px' }}>
                        <EyeIcon /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View Details Modal */}
      {viewDetails && (
        <Portal>
        <div className="modal-bg" onClick={() => setViewDetails(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px', width: '95vw', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header" style={{ flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '36px', height: '36px', background: 'var(--accentBg)', borderRadius: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}>
                  <ChartIcon />
                </div>
                <div>
                  <span className="modal-title">{viewDetails.siteName} — Click Details</span>
                  <p style={{ fontSize: '11px', color: 'var(--text2)', marginTop: '2px' }}>{viewDetails.total} total clicks</p>
                </div>
              </div>
              <button className="modal-close" onClick={() => setViewDetails(null)}><XIcon /></button>
            </div>

            {/* URL */}
            <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
              <span style={{ fontSize: '11px', color: 'var(--text2)', fontWeight: '600' }}>LANDING URL: </span>
              <span style={{ fontSize: '12px', fontFamily: 'monospace', color: 'var(--text)', wordBreak: 'break-all' }}>{viewDetails.landingUrl || '—'}</span>
            </div>

            {/* Device summary */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '10px', padding: '12px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
              {[
                { label: 'Mobile', val: viewDetails.mobile, color: '#ef4444' },
                { label: 'Desktop', val: viewDetails.desktop, color: '#6366f1' },
                { label: 'Tablet', val: viewDetails.tablet, color: '#22c55e' },
              ].map(s => (
                <div key={s.label} style={{ textAlign: 'center', padding: '10px', background: 'var(--bg2)', borderRadius: '10px' }}>
                  <p style={{ fontSize: '22px', fontWeight: '800', color: s.color }}>{s.val}</p>
                  <p style={{ fontSize: '11px', color: 'var(--text2)', fontWeight: '600' }}>{s.label}</p>
                </div>
              ))}
            </div>

            {/* Individual clicks table */}
            <div style={{ overflow: 'auto', flex: 1 }}>
              <table className="tbl" style={{ minWidth: '580px' }}>
                <thead style={{ position: 'sticky', top: 0, background: 'var(--bg2)', zIndex: 1 }}>
                  <tr>
                    <th>#</th><th>DEVICE</th><th>MODEL</th><th>COUNTRY</th><th>STATE</th><th>CITY</th><th>IP</th><th>TIME</th>
                  </tr>
                </thead>
                <tbody>
                  {viewDetails.details.map((d, i) => (
                    <tr key={i}>
                      <td style={{ color: 'var(--text2)', fontSize: '12px' }}>{i + 1}</td>
                      <td>
                        <span style={{
                          fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '20px',
                          background: d.device === 'Mobile' ? 'rgba(239,68,68,.15)' : d.device === 'Tablet' ? 'rgba(34,197,94,.15)' : 'rgba(99,102,241,.15)',
                          color: d.device === 'Mobile' ? '#f87171' : d.device === 'Tablet' ? '#4ade80' : '#818cf8',
                        }}>{d.device}</span>
                      </td>
                      <td style={{ fontSize: '12px', color: 'var(--text)', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.deviceModel || '—'}</td>
                      <td style={{ fontSize: '12px', color: 'var(--text2)' }}>{d.country || '—'}</td>
                      <td style={{ fontSize: '12px', color: 'var(--text2)' }}>{d.state || '—'}</td>
                      <td style={{ fontSize: '12px', color: 'var(--text2)' }}>{d.city || '—'}</td>
                      <td style={{ fontSize: '11px', fontFamily: 'monospace', color: 'var(--text2)' }}>{d.ip ? d.ip.substring(0, 15) : '—'}</td>
                      <td style={{ fontSize: '11px', color: 'var(--text2)', whiteSpace: 'nowrap' }}>
                        {d.createdAt ? new Date(d.createdAt).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )
        </Portal>
      )}

      {/* Reset Confirm */}
      {resetConfirm && (
        <Portal>
        <div className="modal-bg" onClick={() => setResetConfirm(false)}>
          <div className="confirm-dialog" onClick={e => e.stopPropagation()}>
            <div className="confirm-icon" style={{ background: 'rgba(239,68,68,.15)' }}><ResetIcon2 /></div>
            <h3 style={{ fontSize: '17px', fontWeight: '700', color: 'var(--text)', marginBottom: '8px' }}>Reset All Clicks?</h3>
            <p style={{ fontSize: '13px', color: 'var(--text2)', marginBottom: '22px' }}>All click analytics data will be permanently deleted. This cannot be undone.</p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setResetConfirm(false)}>Cancel</button>
              <button className="btn btn-delete" style={{ flex: 1, justifyContent: 'center', background: '#ef4444', color: 'white', border: 'none', gap: '5px' }} onClick={reset}>
                <ResetIcon /> Reset
              </button>
            </div>
          </div>
        </div>
      )
        </Portal>
      )}

      {toast.msg && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.msg}</div>}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

function ChartIcon() { return <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg> }
function MobileIcon() { return <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="2.5"/></svg> }
function DesktopIcon() { return <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg> }
function TabletIcon() { return <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="2.5"/></svg> }
function EyeIcon() { return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> }
function ResetIcon() { return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg> }
function ResetIcon2() { return <svg width="28" height="28" fill="none" stroke="#f87171" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg> }
function XIcon() { return <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> }
