// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SessionPage from '../pages/SessionPage.jsx'

const fixtures = [
  { id: 1, name: 'Alex Clare', email: 'alex@example.com', status: 'active', position: 'Developer', company: 'Example', last_seen: '2026-12-23T10:00:00Z' },
  { id: 2, name: 'Nina Simone', email: 'nina@example.com', status: 'blocked', position: '', company: '', last_seen: '2026-12-20T10:00:00Z' },
  { id: 3, name: 'Frank Zappa', email: 'frank@example.com', status: 'unverified', position: 'Architect', company: 'Example', last_seen: '2026-12-23T11:00:00Z' },
]
const session = { accessToken: 'test-token' }
const json = body => new Response(JSON.stringify(body), { status: 200 })

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

function setup({ selfBlock = false } = {}) {
  let users = structuredClone(fixtures)
  let blocked = false
  const signOut = vi.fn()
  const fetch = vi.fn(async (url, options) => {
    if (blocked) return new Response(JSON.stringify({ error: 'User is blocked' }), { status: 403 })
    if (options.method === 'POST' || options.method === 'DELETE') {
      const ids = options.body ? JSON.parse(options.body).ids : []
      if (url.endsWith('/bulk-block')) {
        users = users.map(user => ids.includes(user.id) ? { ...user, status: 'blocked' } : user)
        blocked = selfBlock
      }
      if (url.endsWith('/bulk-unblock')) users = users.map(user => ids.includes(user.id) ? { ...user, status: 'active' } : user)
      if (url.endsWith('/bulk-delete')) users = users.filter(user => !ids.includes(user.id))
      if (url.endsWith('/unverified')) users = users.filter(user => user.status !== 'unverified')
      return json({ changed: ids.length, deleted: url.endsWith('/unverified') ? 1 : ids.length })
    }
    return json({ users })
  })
  vi.stubGlobal('fetch', fetch)
  render(<SessionPage session={session} onSignOut={signOut} />)
  return { user: userEvent.setup(), fetch, signOut }
}

describe('user management', () => {
  it('loads email and job details, sorts by last seen and filters with select-all', async () => {
    const { user } = setup()
    await screen.findByText('alex@example.com')
    const rows = screen.getAllByRole('row')
    expect(within(rows[1]).getByText('Frank Zappa')).toBeTruthy()
    expect(screen.getByText('Developer, Example')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Block', exact: true }).disabled).toBe(true)
    await user.type(screen.getByRole('searchbox'), 'nina')
    expect(screen.queryByText('Alex Clare')).toBeNull()
    await user.click(screen.getByRole('checkbox', { name: 'Select all visible users' }))
    expect(screen.getByRole('checkbox', { name: 'Select Nina Simone' }).checked).toBe(true)
    await user.clear(screen.getByRole('searchbox'))
    expect(screen.getByRole('checkbox', { name: 'Select all visible users' }).indeterminate).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Email', exact: true }))
    expect(within(screen.getAllByRole('row')[1]).getByText('alex@example.com')).toBeTruthy()
  })

  it.each([
    ['Block', 'Alex Clare', '/bulk-block', 'POST'],
    ['Unblock selected users', 'Nina Simone', '/bulk-unblock', 'POST'],
    ['Delete selected users', 'Alex Clare', '/bulk-delete', 'DELETE'],
  ])('applies %s to selected users and reloads actual state', async (label, name, path, method) => {
    const { user, fetch } = setup()
    await user.click(await screen.findByRole('checkbox', { name: `Select ${name}` }))
    await user.click(screen.getByRole('button', { name: label, exact: true }))
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/1 user/))
    expect(fetch.mock.calls.some(([url, options]) => url.endsWith(path) && options.method === method && options.headers.Authorization === 'Bearer test-token')).toBe(true)
    await waitFor(() => expect(screen.queryByText('1 selected')).toBeNull())
    if (method === 'DELETE') await waitFor(() => expect(screen.queryByText(name)).toBeNull())
  })

  it('deletes all unverified users without requiring selection', async () => {
    const { user } = setup()
    await screen.findByText('Frank Zappa')
    await user.click(screen.getByRole('button', { name: 'Delete unverified users' }))
    await waitFor(() => expect(screen.queryByText('Frank Zappa')).toBeNull())
    expect(screen.getByText('Alex Clare')).toBeTruthy()
  })

  it('signs out after the current account is blocked', async () => {
    const { user, signOut } = setup({ selfBlock: true })
    await user.click(await screen.findByRole('checkbox', { name: 'Select Alex Clare' }))
    await user.click(screen.getByRole('button', { name: 'Block', exact: true }))
    await waitFor(() => expect(signOut).toHaveBeenCalledWith('User is blocked'))
  })
})
