// @vitest-environment jsdom
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App.jsx'
import { readSession, saveSession } from '../lib/session.js'

const json = (body, status = 200) => new Response(JSON.stringify(body), { status })

// JSDOM does not implement native dialog methods.
Object.defineProperties(HTMLDialogElement.prototype, {
  showModal: { configurable: true, value() { this.setAttribute('open', '') } },
  close: { configurable: true, value() { this.removeAttribute('open') } },
})

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  window.history.replaceState({}, '', '/login')
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

async function fillLogin(user) {
  await user.type(screen.getByLabelText('E-mail'), 'test@example.com')
  await user.type(screen.getByLabelText('Password', { exact: true }), 'p')
}

describe('authentication', () => {
  it('hides the password by default and lets the user show it', async () => {
    const user = userEvent.setup()
    render(<App />)
    const input = screen.getByLabelText('Password', { exact: true })
    expect(input.type).toBe('password')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(input.type).toBe('text')
    await user.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(input.type).toBe('password')
  })

  it.each([false, true])('logs in and persists the token with Remember me = %s', async remember => {
    const user = userEvent.setup()
    const fetch = vi.fn(async url => url.endsWith('/auth/login')
      ? json({ accessToken: 'test-token', expiresIn: 3600, tokenType: 'Bearer' }) : json({ users: [] }))
    vi.stubGlobal('fetch', fetch)
    render(<App />)
    await fillLogin(user)
    if (remember) await user.click(screen.getByRole('checkbox', { name: 'Remember me' }))
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    await screen.findByRole('heading', { name: 'User management' })
    const storage = remember ? localStorage : sessionStorage
    expect(JSON.parse(storage.getItem('task5.session')).accessToken).toBe('test-token')
    expect(fetch.mock.calls.some(([url, options]) => url.endsWith('/users') && options.headers.Authorization === 'Bearer test-token')).toBe(true)
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ email: 'test@example.com', password: 'p' })
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    expect(storage.getItem('task5.session')).not.toBeNull()
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sign out' }))
    expect(localStorage.getItem('task5.session')).toBeNull()
    expect(sessionStorage.getItem('task5.session')).toBeNull()
    await screen.findByRole('heading', { name: 'Sign In to The App' })
  })

  it('shows API login errors without saving a session', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('fetch', vi.fn(async () => json({ error: 'Invalid email or password' }, 401)))
    render(<App />)
    await fillLogin(user)
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Invalid email or password')
    expect(readSession()).toBeNull()
  })

  it('registers and returns to login with a success message and prefilled email', async () => {
    const user = userEvent.setup()
    const fetch = vi.fn(async () => json({ user: { id: 1 } }, 201))
    vi.stubGlobal('fetch', fetch)
    render(<App />)
    await user.click(screen.getByRole('link', { name: 'Sign up' }))
    await user.type(screen.getByLabelText('Full name'), 'Test User')
    await user.type(screen.getByLabelText('Position'), ' Developer ')
    await user.type(screen.getByLabelText('Company'), ' Example Company ')
    await fillLogin(user)
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    await screen.findByRole('heading', { name: 'Sign In to The App' })
    expect(screen.getByRole('status').textContent).toContain('Account created!')
    expect(screen.getByLabelText('E-mail').value).toBe('test@example.com')
    expect(fetch.mock.calls[0][0]).toBe('/api/v1/auth/register')
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ name: 'Test User', email: 'test@example.com', password: 'p', position: 'Developer', company: 'Example Company' })
  })

  it('redirects blocked users from the protected screen to login', async () => {
    saveSession({ accessToken: 'test-token', expiresIn: 3600 }, false)
    window.history.replaceState({}, '', '/users')
    vi.stubGlobal('fetch', vi.fn(async () => json({ error: 'User is blocked' }, 403)))
    render(<App />)
    await screen.findByRole('heading', { name: 'Sign In to The App' })
    expect(screen.getByRole('status').textContent).toContain('User is blocked')
    expect(readSession()).toBeNull()
  })

  it('verifies an email token once even in StrictMode', async () => {
    window.history.replaceState({}, '', '/verification?token=test-token')
    const fetch = vi.fn(async () => json({ message: 'successfully verified' }))
    vi.stubGlobal('fetch', fetch)
    render(<StrictMode><App /></StrictMode>)
    await screen.findByRole('heading', { name: 'Email Verified' })
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch.mock.calls[0][0]).toBe('/api/v1/auth/verify?token=test-token')
  })

  it('shows invalid verification links without sending a request', () => {
    window.history.replaceState({}, '', '/verification')
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    render(<App />)
    expect(screen.getByRole('alert').textContent).toContain('missing its token')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('discards an expired stored session', async () => {
    sessionStorage.setItem('task5.session', JSON.stringify({ accessToken: 'expired', expiresAt: Date.now() - 1000 }))
    window.history.replaceState({}, '', '/users')
    render(<App />)
    await waitFor(() => expect(window.location.pathname).toBe('/login'))
    expect(sessionStorage.getItem('task5.session')).toBeNull()
  })
})
