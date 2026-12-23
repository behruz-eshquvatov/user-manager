import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, BrushCleaning, CircleAlert, CircleCheck, LockKeyhole, RefreshCw, Search, Trash2, UnlockKeyhole, UsersRound } from 'lucide-react'
import { format, formatDistanceToNow, isValid } from 'date-fns'
import SignOutButton from '../components/SignOutButton.jsx'
import { apiRequest } from '../lib/api.js'

const statusLabels = { active: 'Active', blocked: 'Blocked', unverified: 'Unverified' }

function LastSeen({ value }) {
  const date = new Date(value)
  if (!value || !isValid(date)) return <span className="muted">Never</span>
  return <time dateTime={date.toISOString()} title={format(date, 'MMMM d, yyyy HH:mm:ss')}>{formatDistanceToNow(date, { addSuffix: true })}</time>
}

export default function SessionPage({ session, onSignOut }) {
  const [users, setUsers] = useState([])
  const [selected, setSelected] = useState([])
  const [filter, setFilter] = useState('')
  const [sort, setSort] = useState({ column: 'last_seen', direction: 'desc' })
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)
  const [, setClock] = useState(0)

  const handleError = useCallback(err => {
    if (err.status === 401 || err.status === 403) onSignOut(err.message)
    else setNotice({ type: 'error', message: err.message })
  }, [onSignOut])

  const loadUsers = useCallback(async () => {
    try {
      const result = await apiRequest('/users', { token: session.accessToken })
      setUsers(result.users)
      setSelected(ids => ids.filter(id => result.users.some(user => user.id === id)))
    } catch (err) {
      handleError(err)
    } finally {
      setLoading(false)
    }
  }, [session.accessToken, handleError])

  useEffect(() => {
    let active = true
    apiRequest('/users', { token: session.accessToken })
      .then(result => { if (active) setUsers(result.users) })
      .catch(err => { if (active) handleError(err) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [session.accessToken, handleError])

  useEffect(() => {
    const timer = window.setInterval(() => setClock(value => value + 1), 60000)
    return () => window.clearInterval(timer)
  }, [])

  const visibleUsers = useMemo(() => {
    const query = filter.trim().toLowerCase()
    return users.filter(user => [user.name, user.email, user.company, user.position, user.status]
      .some(value => String(value || '').toLowerCase().includes(query)))
      .sort((a, b) => {
        let comparison
        if (sort.column === 'last_seen') comparison = (Date.parse(a.last_seen) || 0) - (Date.parse(b.last_seen) || 0)
        else comparison = String(a[sort.column] || '').localeCompare(String(b[sort.column] || ''), undefined, { sensitivity: 'base' })
        return (sort.direction === 'asc' ? comparison : -comparison) || a.id - b.id
      })
  }, [users, filter, sort])

  const selectedUsers = users.filter(user => selected.includes(user.id))
  const visibleSelected = visibleUsers.filter(user => selected.includes(user.id)).length
  const allVisibleSelected = visibleUsers.length > 0 && visibleSelected === visibleUsers.length
  const disabled = loading || busy

  function toggleAll() {
    const visibleIds = visibleUsers.map(user => user.id)
    setSelected(ids => allVisibleSelected ? ids.filter(id => !visibleIds.includes(id)) : [...new Set([...ids, ...visibleIds])])
  }

  function changeSort(column) {
    setSort(previous => ({ column, direction: previous.column === column && previous.direction === 'asc' ? 'desc' : 'asc' }))
  }

  async function performAction(action) {
    if (busy) return
    const ids = selectedUsers.filter(user => action === 'block' ? user.status !== 'blocked' : action === 'unblock' ? user.status === 'blocked' : true).map(user => user.id)
    const routes = {
      block: ['/users/bulk-block', 'POST'],
      unblock: ['/users/bulk-unblock', 'POST'],
      delete: ['/users/bulk-delete', 'DELETE'],
      unverified: ['/users/unverified', 'DELETE'],
    }
    const [path, method] = routes[action]
    setBusy(true)
    setNotice(null)
    try {
      const result = await apiRequest(path, {
        token: session.accessToken, method,
        ...(action !== 'unverified' ? { body: JSON.stringify({ ids }) } : {}),
      })
      const count = action === 'unverified' || action === 'delete' ? result.deleted : result.changed
      const verb = action === 'block' ? 'blocked' : action === 'unblock' ? 'unblocked' : 'deleted'
      setNotice({ type: 'success', message: `${count} ${action === 'unverified' ? 'unverified ' : ''}user${count === 1 ? '' : 's'} ${verb}.` })
      setSelected([])
      // This request also detects self-blocking or self-deletion and returns to login.
      await loadUsers()
    } catch (err) {
      handleError(err)
      // A lost response can still mean the operation committed. Reload actual state.
      await loadUsers()
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="users-page">
      <header className="users-header">
        <div className="users-brand"><UsersRound size={21} /><span>User manager</span></div>
        <SignOutButton onSignOut={onSignOut} />
      </header>
      <section className="users-content" aria-labelledby="users-title">
        <div className="users-heading">
          <div><h1 id="users-title">User management</h1><p>Manage accounts and access in one place.</p></div>
          <button className="refresh-button" title="Refresh users" aria-label="Refresh users" disabled={disabled} onClick={() => { setLoading(true); setNotice(null); loadUsers() }}><RefreshCw size={17} /></button>
        </div>
        {notice && <div className={`notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
          {notice.type === 'error' ? <CircleAlert size={18} /> : <CircleCheck size={18} />}<span>{notice.message}</span>
        </div>}
        <div className="users-toolbar" role="toolbar" aria-label="User actions">
          <div className="toolbar-actions" role="group" aria-label="Bulk actions">
            <button className="toolbar-button" disabled={disabled || !selectedUsers.some(user => user.status !== 'blocked')} title="Block selected users" onClick={() => performAction('block')}><LockKeyhole size={16} /><span>Block</span></button>
            <button className="toolbar-button icon-only" disabled={disabled || !selectedUsers.some(user => user.status === 'blocked')} aria-label="Unblock selected users" title="Unblock selected users" onClick={() => performAction('unblock')}><UnlockKeyhole size={17} /></button>
            <button className="toolbar-button danger icon-only" disabled={disabled || !selected.length} aria-label="Delete selected users" title="Delete selected users permanently" onClick={() => performAction('delete')}><Trash2 size={17} /></button>
            <button className="toolbar-button danger icon-only" disabled={disabled || !users.some(user => user.status === 'unverified')} aria-label="Delete unverified users" title="Delete all unverified users permanently" onClick={() => performAction('unverified')}><BrushCleaning size={18} /></button>
          </div>
          <label className="users-filter"><Search size={16} aria-hidden="true" /><input type="search" aria-label="Filter users" placeholder="Filter users…" value={filter} onChange={event => setFilter(event.target.value)} /></label>
        </div>
        <div className="table-scroll" aria-busy={disabled}>
          <table className="users-table">
            <caption className="sr-only">User accounts. Select rows to manage their access using the toolbar.</caption>
            <thead><tr>
              <th className="checkbox-cell"><input type="checkbox" aria-label="Select all visible users" checked={allVisibleSelected} disabled={disabled || !visibleUsers.length} ref={element => { if (element) element.indeterminate = visibleSelected > 0 && !allVisibleSelected }} onChange={toggleAll} /></th>
              {[[ 'name', 'Name' ], [ 'email', 'Email' ], [ 'status', 'Status' ], [ 'last_seen', 'Last seen' ]].map(([column, label]) => (
                <th key={column} aria-sort={sort.column === column ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button onClick={() => changeSort(column)} title={`Sort by ${label.toLowerCase()}`}>{label}{sort.column === column && (sort.direction === 'asc' ? <ArrowUp size={15} /> : <ArrowDown size={15} />)}</button>
                </th>
              ))}
            </tr></thead>
            <tbody>
              {loading && !users.length ? <tr><td colSpan={5} className="empty-table"><span role="status">Loading users…</span></td></tr> : visibleUsers.length ? visibleUsers.map(user => (
                <tr key={user.id} className={`${user.status === 'blocked' ? 'blocked-row' : ''} ${selected.includes(user.id) ? 'selected-row' : ''}`}>
                  <td className="checkbox-cell"><input type="checkbox" aria-label={`Select ${user.name}`} checked={selected.includes(user.id)} disabled={disabled} onChange={() => setSelected(ids => ids.includes(user.id) ? ids.filter(id => id !== user.id) : [...ids, user.id])} /></td>
                  <td><span className="user-name">{user.name}</span><span className="user-detail">{[user.position, user.company].filter(Boolean).join(', ') || 'N/A'}</span></td>
                  <td>{user.email}</td>
                  <td><span className={`user-status status-${user.status}`}>{statusLabels[user.status] || user.status}</span></td>
                  <td><LastSeen value={user.last_seen} /></td>
                </tr>
              )) : <tr><td colSpan={5} className="empty-table">{filter ? 'No users match your filter.' : notice?.type === 'error' ? 'Unable to load users. Try refreshing.' : 'No users yet.'}</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="table-summary" aria-live="polite"><span>{visibleUsers.length} of {users.length} users</span><span>{busy ? 'Applying changes…' : selected.length ? `${selected.length} selected` : 'Select users to manage access'}</span></div>
      </section>
    </main>
  )
}
