import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CircleAlert, CircleCheck, MailCheck } from 'lucide-react'
import AuthLayout from '../components/AuthLayout.jsx'
import { apiRequest } from '../lib/api.js'

export default function VerificationPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const [result, setResult] = useState(null)
  const request = useRef(null)
  const state = !token ? 'error' : (result?.token === token ? result.state : 'pending')
  const message = !token ? 'This verification link is missing its token.' : (result?.token === token ? result.message : '')

  useEffect(() => {
    if (!token) return
    let active = true
    // Reuse the request during React's development effect check: tokens are single-use.
    if (request.current?.token !== token) {
      request.current = {
        token,
        promise: apiRequest(`/auth/verify?token=${encodeURIComponent(token)}`, { method: 'POST' }),
      }
    }
    request.current.promise
      .then(() => { if (active) setResult({ token, state: 'success', message: 'Your email address has been verified.' }) })
      .catch(err => { if (active) setResult({ token, state: 'error', message: err.message }) })
    return () => { active = false }
  }, [token])

  return (
    <AuthLayout>
      <div className="auth-form-wrap verification">
        <MailCheck className="verification-icon" size={36} strokeWidth={1.4} />
        <p className="eyebrow">One last step</p>
        <h1>{state === 'success' ? 'Email Verified' : 'Verify Your Email'}</h1>
        <p className="supporting-text">{state === 'pending' ? 'Confirming your email address…' : state === 'success' ? 'Your account is now active. You’re ready to go.' : 'We couldn’t verify your email address.'}</p>
        {message && <div className={`notice ${state === 'success' ? 'success' : 'error'}`} role={state === 'error' ? 'alert' : 'status'}>
          {state === 'success' ? <CircleCheck size={18} /> : <CircleAlert size={18} />}<span>{message}</span>
        </div>}
        {state === 'pending' ? <p role="status" className="form-note">Please wait a moment.</p> : <Link className="primary-button" to="/login">Continue to sign in</Link>}
      </div>
    </AuthLayout>
  )
}
