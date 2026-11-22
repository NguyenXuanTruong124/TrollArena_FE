import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import authService from '@/services/authService'
import './LoginPage.css'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || null

  const [form, setForm] = useState({ username: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [shake, setShake] = useState(false)

  // Nếu đã đăng nhập rồi thì redirect luôn
  useEffect(() => {
    if (authService.isAuthenticated()) {
      const user = authService.getCurrentUser()
      const target = from || (user?.role === 'admin' ? '/admin' : '/topup')
      navigate(target, { replace: true })
    }
  }, [navigate, from])

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.username.trim() || !form.password.trim()) {
      setError('Please enter both username and password.')
      triggerShake()
      return
    }

    setLoading(true)
    setError('')
    try {
      const res = await authService.login({
        username: form.username.trim(),
        password: form.password,
      })

      const user = res?.user
      // Only block if attempting to access admin without admin role
      if (from && from.startsWith('/admin') && user && user.role !== 'admin') {
        await authService.logout()
        setError('This account does not have permission to access the admin portal.')
        triggerShake()
        return
      }

      // Sync auth event across app
      window.dispatchEvent(new Event('auth-change'))

      // Navigate: If prior page exists navigate there; else admin -> /admin, user -> /topup
      const targetDestination = from || (user?.role === 'admin' ? '/admin' : '/topup')
      navigate(targetDestination, { replace: true })
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Login failed. Please check your credentials.'
      setError(msg)
      triggerShake()
    } finally {
      setLoading(false)
    }
  }

  function triggerShake() {
    setShake(true)
    setTimeout(() => setShake(false), 600)
  }

  return (
    <div className="login-page">
      {/* Animated background orbs */}
      <div className="login-bg">
        <div className="login-orb login-orb-1" />
        <div className="login-orb login-orb-2" />
        <div className="login-orb login-orb-3" />
        <div className="login-grid" />
      </div>

      <div className={`login-card ${shake ? 'shake' : ''}`}>
        {/* Logo / Brand */}
        <div className="login-brand">
          <div className="login-logo">
            <span className="login-logo-icon">⚔️</span>
            <div className="login-logo-glow" />
          </div>
          <h1 className="login-title">TrollArena</h1>
          <p className="login-subtitle">
            {from && from.startsWith('/admin') ? 'Admin Portal' : 'Account Sign In & Gems Management'}
          </p>
        </div>

        {/* Form */}
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="login-field">
            <label className="login-label" htmlFor="username">
              Username
            </label>
            <div className="login-input-wrap">
              <span className="login-input-icon">👤</span>
              <input
                id="username"
                name="username"
                type="text"
                className="login-input"
                placeholder="Enter username..."
                value={form.username}
                onChange={handleChange}
                autoComplete="username"
                autoFocus
                disabled={loading}
              />
            </div>
          </div>

          <div className="login-field">
            <label className="login-label" htmlFor="password">
              Password
            </label>
            <div className="login-input-wrap">
              <span className="login-input-icon">🔒</span>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="login-input"
                placeholder="Enter password..."
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                disabled={loading}
              />
              <button
                type="button"
                className="login-eye-btn"
                onClick={() => setShowPassword((v) => !v)}
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          {error && (
            <div className="login-error" role="alert">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="login-btn"
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="login-spinner" />
                Signing in...
              </>
            ) : (
              <>
                <span>🚀</span>
                Sign In
              </>
            )}
          </button>
        </form>

        <div className="login-quick-links" style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '16px', fontSize: '13px' }}>
          <Link to="/" style={{ color: '#a855f7', textDecoration: 'none', fontWeight: '500' }}>
            🏠 Home
          </Link>
          <span style={{ color: 'rgba(255,255,255,0.2)' }}>|</span>
          <Link to="/topup" style={{ color: '#06b6d4', textDecoration: 'none', fontWeight: '500' }}>
            💎 Top-Up Gems
          </Link>
        </div>

        <p className="login-footer">
          TrollArena &copy; 2026 — Christmas Lost Gifts
        </p>
      </div>
    </div>
  )
}
