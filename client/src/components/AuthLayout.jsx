import authImage from '../assets/auth.png'

export default function AuthLayout({ children }) {
  return (
    <main className="auth-layout">
      <section className="auth-panel" aria-label="Account access">
        <div className="auth-content">{children}</div>
      </section>
      <div className="auth-art" aria-hidden="true">
        <img src={authImage} alt="" />
      </div>
    </main>
  )
}
