import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { CircleAlert, CircleCheck } from 'lucide-react'
import AuthLayout from '../components/AuthLayout.jsx'
import FormField from '../components/FormField.jsx'
import { apiRequest } from '../lib/api.js'
import { saveSession } from '../lib/session.js'

export default function AuthPage({ mode, session, onSignIn, message }) {
  const registration = mode === 'register'
  const navigate = useNavigate()
  const location = useLocation()
  const [remember, setRemember] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  if (session) return <Navigate to="/users" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    if (pending) return
    const form = new FormData(event.currentTarget)
    const password = form.get('password')
    if (new TextEncoder().encode(password).length > 72) {
      setError('Your password must be no more than 72 bytes. Some characters use more than one byte.')
      return
    }
    const payload = { email: form.get('email').trim(), password }
    if (registration) {
      payload.name = form.get('name').trim()
      payload.position = form.get('position').trim() || null
      payload.company = form.get('company').trim() || null
      if (!payload.name) {
        setError('Please enter your name.')
        return
      }
    }
    setError('')
    setPending(true)
    try {
      const result = await apiRequest(registration ? '/auth/register' : '/auth/login', {
        method: 'POST', body: JSON.stringify(payload),
      })
      if (registration) {
        navigate('/login', { replace: true, state: { registered: true, email: payload.email } })
      } else {
        onSignIn(saveSession(result, remember))
        navigate('/users', { replace: true })
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthLayout>
      <div className="auth-form-wrap">
        <div className="form-heading">
          <p className="eyebrow">{registration ? 'Your journey starts here' : 'Start your journey'}</p>
          <h1>{registration ? 'Create Your Account' : 'Sign In to The App'}</h1>
        </div>
        {!registration && location.state?.registered && (
          <div className="notice success" role="status"><CircleCheck size={18} />
            <span>Account created! Check your inbox to verify your email. You can sign in now.</span>
          </div>
        )}
        {!registration && !location.state?.registered && (location.state?.message || message) && (
          <div className="notice" role="status">{location.state?.message || message}</div>
        )}
        <form onSubmit={handleSubmit} className="auth-form">
          <fieldset disabled={pending}>
            {registration && <FormField label="Full name" name="name" autoComplete="name" placeholder="Your name" required maxLength={150} />}
            <FormField label="E-mail" name="email" type="email" autoComplete="email" placeholder="you@example.com"
              defaultValue={!registration ? location.state?.email || '' : ''} required maxLength={150} />
            {registration && (
              <>
                <FormField label="Position" name="position" autoComplete="organization-title" placeholder="Your position (optional)" maxLength={150} />
                <FormField label="Company" name="company" autoComplete="organization" placeholder="Your company (optional)" maxLength={150} />
              </>
            )}
            <FormField label="Password" name="password" type="password" autoComplete={registration ? 'new-password' : 'current-password'} placeholder="Enter your password" required />
            {!registration && (
              <label className="remember-me"><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} />Remember me</label>
            )}
            {error && <div className="notice error" role="alert"><CircleAlert size={18} /><span>{error}</span></div>}
            <button className="primary-button" type="submit" aria-busy={pending}>
              {pending ? (registration ? 'Creating account…' : 'Signing in…') : (registration ? 'Create account' : 'Sign in')}
            </button>
          </fieldset>
        </form>
        {registration && <p className="form-note">Verify your email whenever you’re ready. You can get started right away.</p>}
        <p className="account-switch">
          {registration ? 'Already have an account?' : 'Don’t have an account?'}{' '}
          <Link to={registration ? '/login' : '/register'}>{registration ? 'Sign in' : 'Sign up'}</Link>
        </p>
      </div>
    </AuthLayout>
  )
}
