import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import authService from '@/services/authService'
import './LoginPage.css'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/admin'

  const [form, setForm] = useState({ username: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [shake, setShake] = useState(false)

  // Nếu đã đăng nhập rồi thì redirect luôn
  useEffect(() => {
    if (authService.isAuthenticated()) {
      navigate(from, { replace: true })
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

      // Kiểm tra role admin
      const user = res?.user
      if (user && user.role !== 'admin') {
        await authService.logout()
        setError('Tài khoản này không có quyền truy cập trang quản trị.')
        triggerShake()
        return
      }

      navigate(from, { replace: true })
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
          <p className="login-subtitle">Admin Portal</p>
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

        <p className="login-footer">
          TrollArena Admin &copy; 2026 — Chỉ dành cho quản trị viên
        </p>
      </div>
    </div>
  )
}
