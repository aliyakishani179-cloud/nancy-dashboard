'use client'
import React from 'react'
import { createPortal } from 'react-dom'
import { useState, useEffect, useRef } from 'react'

function Portal({ children }: { children: React.ReactNode }) {
  const [m, setM] = useState(false)
  useEffect(() => { setM(true) }, [])
  if (!m) return null
  return createPortal(children, document.body)
}

interface User {
  _id: string; name: string; email: string; slug: string
  adminId?: string; adminName?: string; plainPassword: string
  createdAt: string; deletedByAdmin?: boolean
}

export default function SuperAdminAllUsersPage() {
  const [users, setUsers]     = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [deleteConfirm, setDeleteConfirm] = useState<{ show: boolean; id: string; name: string }>({ show: false, id: '', name: '' })
  const [toast, setToast]     = useState('')
  const [copyTip, setCopyTip] = useState<string | null>(null)
  const [revealPw, setRevealPw] = useState<Record<string, boolean>>({})
  const [filter, setFilter]   = useState<'all' | 'active' | 'admin-deleted'>('all')
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  const copy = (val: string, key: string) => {
    if (!val) return
    navigator.clipboard.writeText(val)
    setCopyTip(key)
    if (timers.current[key]) clearTimeout(timers.current[key])
    timers.current[key] = setTimeout(() => setCopyTip(null), 1600)
  }

  const load = async () => {
    try {
      const d = await fetch('/api/users').then(r => r.json())
      if (d.users) setUsers(d.users)
    } catch (e) { console.error(e) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const toast$ = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2500) }

  const del = async (id: string) => {
    await fetch(`/api/users/${id}`, { method: 'DELETE' })
    setUsers(p => p.filter(u => u._id !== id))
    setDeleteConfirm({ show: false, id: '', name: '' })
    toast$('User hidden from SuperAdmin view')
  }

  const filtered = users.filter(u => {
    if (filter === 'active')        return !u.deletedByAdmin
    if (filter === 'admin-deleted') return !!u.deletedByAdmin
    return true
  })

  const activeCount = users.filter(u => !u.deletedByAdmin).length
  const hiddenCount = users.filter(u =>  u.deletedByAdmin).length

  const CopyTip = () => <span style={{ position: 'absolute', bottom: 'calc(100%+5px)', left: '50%', transform: 'translateX(-50%)', background: '#22c55e', color: 'white', fontSize: '10px', fontWeight: '700', padding: '3px 8px', borderRadius: '5px', whiteSpace: 'nowrap', zIndex: 9 }}>✓ Copied!</span>

  return (
    <div className="fade-up">
      <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '21px', fontWeight: '700', color: 'var(--text)' }}>All Users</h1>
          <p style={{ fontSize: '13px', color: 'var(--text2)', marginTop: '2px' }}>
            {users.length} visible · <span style={{ color: '#4ade80' }}>{activeCount} active</span>
            {hiddenCount > 0 && <> · <span style={{ color: '#f87171' }}>{hiddenCount} hidden by admin</span></>}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {(['all', 'active', 'admin-deleted'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ padding: '5px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', border: '1px solid', background: filter === f ? (f === 'admin-deleted' ? 'rgba(239,68,68,.15)' : f === 'active' ? 'rgba(34,197,94,.12)' : 'var(--accent)') : 'var(--bg2)', color: filter === f ? (f === 'admin-deleted' ? '#f87171' : f === 'active' ? '#4ade80' : 'white') : 'var(--text2)', borderColor: filter === f ? (f === 'admin-deleted' ? 'rgba(239,68,68,.3)' : f === 'active' ? 'rgba(34,197,94,.3)' : 'var(--accent)') : 'var(--border)' }}>
              {f === 'all' ? 'All' : f === 'active' ? 'Active' : 'Hidden by Admin'}
            </button>
          ))}
        </div>
      </div>

      <div style={{ background: 'rgba(245,158,11,.06)', border: '1px solid rgba(245,158,11,.2)', borderRadius: '10px', padding: '10px 14px', marginBottom: '16px', fontSize: '12px', color: 'var(--text2)', lineHeight: '1.7' }}>
        <strong style={{ color: '#f59e0b' }}>⚡ Delete Rule:</strong> Deleting here hides the user <strong style={{ color: 'var(--text)' }}>only from SuperAdmin view</strong>. Admin and User dashboards are <strong style={{ color: '#4ade80' }}>not affected</strong>.
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '36px', height: '36px', background: 'rgba(99,102,241,.15)', borderRadius: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#818cf8' }}>
            <UsersIcon />
          </div>
          <div>
            <h2 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text)' }}>User Directory</h2>
            <p style={{ fontSize: '12px', color: 'var(--text2)' }}>Showing {filtered.length} of {users.length} users</p>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text2)' }}>
            <div style={{ width: '28px', height: '28px', border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin .8s linear infinite', margin: '0 auto 10px' }}></div>
            Loading...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text2)' }}>
            <p style={{ fontSize: '36px', marginBottom: '8px', opacity: .4 }}>👥</p>
            <p>No users found.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl">
              <thead>
                <tr><th>#</th><th>NAME</th><th>EMAIL</th><th>PASSWORD</th><th>UNDER ADMIN</th><th>SLUG</th><th>CREATED</th><th>STATUS</th><th>ACTION</th></tr>
              </thead>
              <tbody>
                {filtered.map((u, i) => (
                  <tr key={u._id} style={u.deletedByAdmin ? { background: 'rgba(239,68,68,.03)' } : {}}>
                    <td style={{ color: 'var(--text2)' }}>{i + 1}</td>
                    <td>
                      <span onClick={() => copy(u.name, u._id + '-nm')} style={{ position: 'relative', display: 'inline-block', cursor: 'pointer', fontWeight: '600' }}>
                        {copyTip === u._id + '-nm' && <CopyTip />}
                        {u.name}
                      </span>
                    </td>
                    <td>
                      <span onClick={() => copy(u.email, u._id + '-em')} style={{ position: 'relative', display: 'inline-block', cursor: 'pointer', color: 'var(--text2)' }}>
                        {copyTip === u._id + '-em' && <CopyTip />}
                        {u.email}
                      </span>
                    </td>
                    <td>
                      <button className="pw-reveal" style={{ position: 'relative' }} onClick={() => { setRevealPw(p => ({ ...p, [u._id]: !p[u._id] })); if (u.plainPassword) copy(u.plainPassword, u._id + '-pw') }}>
                        {copyTip === u._id + '-pw' && <CopyTip />}
                        {revealPw[u._id] ? (u.plainPassword || '(hidden)') : '••••••••'}
                      </button>
                    </td>
                    <td>{u.adminName ? <span className="badge badge-blue">{u.adminName}</span> : <span style={{ color: 'var(--text2)', fontSize: '12px' }}>—</span>}</td>
                    <td>
                      <span onClick={() => copy(u.slug, u._id + '-sl')} style={{ position: 'relative', display: 'inline-block', cursor: 'pointer' }}>
                        {copyTip === u._id + '-sl' && <CopyTip />}
                        <span style={{ display: 'block', maxWidth: '130px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', background: 'var(--bg2)', borderRadius: '6px', padding: '3px 8px', fontSize: '11px', color: 'var(--text2)', fontFamily: 'monospace' }} title={u.slug}>{u.slug}</span>
                      </span>
                    </td>
                    <td style={{ fontSize: '12px', color: 'var(--text2)' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>{u.deletedByAdmin ? <span className="badge badge-red" style={{ fontSize: '10px' }}>Admin hidden</span> : <span className="badge badge-green" style={{ fontSize: '10px' }}>Active</span>}</td>
                    <td>
                      <button onClick={() => setDeleteConfirm({ show: true, id: u._id, name: u.name })} className="btn btn-delete btn-sm" style={{ gap: '4px' }}>
                        <TrashIcon /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {deleteConfirm.show && (
        <Portal>
          <div className="modal-bg" onClick={() => setDeleteConfirm({ show: false, id: '', name: '' })}>
            <div className="confirm-dialog" onClick={e => e.stopPropagation()}>
              <div className="confirm-icon" style={{ background: 'rgba(239,68,68,.15)' }}><TrashIcon2 /></div>
              <h3 style={{ fontSize: '17px', fontWeight: '700', color: 'var(--text)', marginBottom: '8px' }}>Hide from SuperAdmin?</h3>
              <p style={{ fontSize: '13px', color: 'var(--text2)', marginBottom: '6px' }}>Hide <strong style={{ color: 'var(--text)' }}>{deleteConfirm.name}</strong> from your view?</p>
              <p style={{ fontSize: '12px', color: '#4ade80', marginBottom: '22px' }}>✓ Admin and User dashboards will <strong>NOT</strong> be affected.</p>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setDeleteConfirm({ show: false, id: '', name: '' })}>Cancel</button>
                <button className="btn btn-delete" style={{ flex: 1, justifyContent: 'center', background: '#ef4444', color: 'white', border: 'none', gap: '5px' }} onClick={() => del(deleteConfirm.id)}>
                  <TrashIcon /> Hide
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {toast && <Portal><div className="toast toast-success">{toast}</div></Portal>}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

function UsersIcon() { return <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg> }
function TrashIcon() { return <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4h6v2" /></svg> }
function TrashIcon2() { return <svg width="28" height="28" fill="none" stroke="#f87171" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4h6v2" /></svg> }
