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
      setError('Vui lòng nhập đầy đủ tài khoản và mật khẩu.')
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
      // Chỉ chặn nếu cố tình truy cập vào trang Admin mà tài khoản không phải admin
      if (from && from.startsWith('/admin') && user && user.role !== 'admin') {
        await authService.logout()
        setError('Tài khoản này không có quyền truy cập trang quản trị.')
        triggerShake()
        return
      }

      // Phát event đồng bộ đăng nhập cho toàn bộ ứng dụng
      window.dispatchEvent(new Event('auth-change'))

      // Điều hướng: Nếu có trang trước đó thì đến trang đó, nếu không: admin -> /admin, user -> /topup
      const targetDestination = from || (user?.role === 'admin' ? '/admin' : '/topup')
      navigate(targetDestination, { replace: true })
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Đăng nhập thất bại. Vui lòng kiểm tra lại.'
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
            {from && from.startsWith('/admin') ? 'Admin Portal' : 'Cổng Đăng Nhập & Nạp Gems'}
          </p>
        </div>

        {/* Form */}
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="login-field">
            <label className="login-label" htmlFor="username">
              Tài khoản
            </label>
            <div className="login-input-wrap">
              <span className="login-input-icon">👤</span>
              <input
                id="username"
                name="username"
                type="text"
                className="login-input"
                placeholder="Nhập username..."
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
              Mật khẩu
            </label>
            <div className="login-input-wrap">
              <span className="login-input-icon">🔒</span>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="login-input"
                placeholder="Nhập mật khẩu..."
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
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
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
                Đang đăng nhập...
              </>
            ) : (
              <>
                <span>🚀</span>
                Đăng nhập
              </>
            )}
          </button>
        </form>

        <div className="login-quick-links" style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '16px', fontSize: '13px' }}>
          <Link to="/" style={{ color: '#a855f7', textDecoration: 'none', fontWeight: '500' }}>
            🏠 Về Trang Chủ
          </Link>
          <span style={{ color: 'rgba(255,255,255,0.2)' }}>|</span>
          <Link to="/topup" style={{ color: '#06b6d4', textDecoration: 'none', fontWeight: '500' }}>
            💎 Gói Nạp Gems
          </Link>
        </div>

        <p className="login-footer">
          TrollArena &copy; 2026 — Đấu Trường Lầy Lội Nhất Vũ Trụ
        </p>
      </div>
    </div>
  )
}
