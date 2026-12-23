import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import AuthPage from './pages/AuthPage.jsx'
import VerificationPage from './pages/VerificationPage.jsx'
import SessionPage from './pages/SessionPage.jsx'
import { clearSession, readSession } from './lib/session.js'

function AppRoutes() {
  const [session, setSession] = useState(readSession)
  const navigate = useNavigate()
  const [authMessage, setAuthMessage] = useState('')

  const signOut = useCallback(message => {
    clearSession()
    setAuthMessage(message || 'You’ve been signed out.')
    setSession(null)
    navigate('/login', { replace: true, state: { message: message || 'You’ve been signed out.' } })
  }, [navigate])

  useEffect(() => {
    if (!session) return
    const timer = window.setTimeout(() => signOut('Your session expired. Please sign in again.'), Math.max(0, session.expiresAt - Date.now()))
    return () => window.clearTimeout(timer)
  }, [session, signOut])

  useEffect(() => {
    const syncSession = () => setSession(readSession())
    window.addEventListener('storage', syncSession)
    return () => window.removeEventListener('storage', syncSession)
  }, [])

  return (
    <Routes>
      <Route path="/login" element={<AuthPage key="login" mode="login" session={session} onSignIn={value => { setAuthMessage(''); setSession(value) }} message={authMessage} />} />
      <Route path="/register" element={<AuthPage key="register" mode="register" session={session} onSignIn={value => { setAuthMessage(''); setSession(value) }} message={authMessage} />} />
      <Route path="/verification" element={<VerificationPage />} />
      <Route path="/users" element={session ? <SessionPage session={session} onSignOut={signOut} /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to={session ? '/users' : '/login'} replace />} />
    </Routes>
  )
}

export default function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>
}
