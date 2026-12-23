const SESSION_KEY = 'task5.session'

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_KEY)
}

export function readSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY) || 'null')
    if (session?.accessToken && Number.isFinite(session.expiresAt) && session.expiresAt > Date.now()) return session
  } catch {
    // Ignore invalid saved data and ask the user to sign in again.
  }
  clearSession()
  return null
}

export function saveSession(result, remember) {
  clearSession()
  const session = { accessToken: result.accessToken, expiresAt: Date.now() + result.expiresIn * 1000 }
  const storage = remember ? localStorage : sessionStorage
  storage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}
