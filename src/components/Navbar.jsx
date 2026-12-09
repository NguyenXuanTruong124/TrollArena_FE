import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import authService from '@/services/authService'
import './Navbar.css'

export default function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const [currentUser, setCurrentUser] = useState(authService.getCurrentUser())
  const [isScrolled, setIsScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef(null)

  // Đồng bộ user state khi route thay đổi hoặc nhận auth event
  useEffect(() => {
    const updateUser = () => setCurrentUser(authService.getCurrentUser())
    updateUser()

    if (authService.isAuthenticated()) {
      authService.getProfile().then((u) => {
        if (u) setCurrentUser(u)
      }).catch(() => {})
    }

    window.addEventListener('storage', updateUser)
    window.addEventListener('auth-change', updateUser)
    return () => {
      window.removeEventListener('storage', updateUser)
      window.removeEventListener('auth-change', updateUser)
    }
  }, [location])

  // Đóng menu khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleLogout = async () => {
    try {
      await authService.logout()
    } catch (err) {
      console.warn('Logout API response:', err)
    } finally {
      setCurrentUser(null)
      setUserMenuOpen(false)
      setMobileMenuOpen(false)
      window.dispatchEvent(new Event('auth-change'))
      navigate('/')
    }
  }

  const userGems =
    currentUser?.wallets?.gems ??
    currentUser?.wallet?.gems ??
    currentUser?.gems ??
    currentUser?.gem ??
    0

  const isActive = (path) => {
    if (path === '/' && location.pathname === '/') return true
    if (path !== '/' && location.pathname.startsWith(path)) return true
    return false
  }

  return (
    <header className={`ta-navbar ${isScrolled ? 'scrolled' : ''}`}>
      <div className="ta-nav-container">
        {/* Logo */}
        <Link to="/" className="ta-nav-brand">
          <div className="ta-brand-icon">⚔️</div>
          <div className="ta-brand-text">
            <span className="ta-brand-name">TrollArena</span>
            <span className="ta-brand-tag">Online</span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="ta-nav-links">
          <Link to="/" className={`ta-nav-link ${isActive('/') ? 'active' : ''}`}>
            Home
          </Link>
          <Link to="/topup" className={`ta-nav-link ta-nav-link-highlight ${isActive('/topup') ? 'active' : ''}`}>
            <span className="ta-gem-badge">💎</span>
            Top-Up Gems
          </Link>
          <a href="/#download" className="ta-nav-link">
            Download Game
          </a>
        </nav>

        {/* Right CTA / Auth Status */}
        <div className="ta-nav-actions">
          {currentUser ? (
            <div className={`ta-user-dropdown ${userMenuOpen ? 'open' : ''}`} ref={userMenuRef}>
              <button
                type="button"
                className="ta-user-pill"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-label="User menu"
              >
                <span className="ta-user-avatar">👤</span>
                <span className="ta-user-name">{currentUser.username || 'Player'}</span>
                <span className="ta-nav-gems-badge" title="Gems Balance">
                  💎 {userGems.toLocaleString()}
                </span>
                {currentUser.role === 'admin' && (
                  <span className="ta-admin-tag">ADMIN</span>
                )}
                <span className="ta-dropdown-arrow">{userMenuOpen ? '▲' : '▼'}</span>
              </button>

              <div className={`ta-user-menu ${userMenuOpen ? 'show' : ''}`}>
                <div className="ta-menu-header">
                  <span className="ta-menu-user-name">{currentUser.username}</span>
                  <span className="ta-menu-user-role">{currentUser.role || 'Player'}</span>
                  <div className="ta-menu-gems-box">
                    <span>Balance:</span>
                    <strong className="ta-gems-strong">💎 {userGems.toLocaleString()} Gems</strong>
                  </div>
                </div>
                {currentUser.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="ta-menu-item ta-menu-admin"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    🛡️ Admin Dashboard
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="ta-menu-item"
                  onClick={() => setUserMenuOpen(false)}
                >
                  👤 My Profile
                </Link>
                <Link
                  to="/topup"
                  className="ta-menu-item"
                  onClick={() => setUserMenuOpen(false)}
                >
                  💎 Top-Up Gems
                </Link>
                <Link
                  to="/payment/history"
                  className="ta-menu-item"
                  onClick={() => setUserMenuOpen(false)}
                >
                  📜 Payment History
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="ta-menu-item ta-menu-logout"
                >
                  🚪 Logout
                </button>
              </div>
            </div>
          ) : (
            <Link to="/login" className="ta-btn ta-btn-login">
              Sign In
            </Link>
          )}

          <Link to="/topup" className="ta-btn ta-btn-primary">
            <span>💎</span>
            <span className="ta-btn-text">Top-Up Gems Now</span>
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            className="ta-mobile-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="ta-mobile-menu">
          <Link to="/" onClick={() => setMobileMenuOpen(false)}>
            Home
          </Link>
          <Link to="/topup" onClick={() => setMobileMenuOpen(false)}>
            💎 Top-Up Gems
          </Link>
          {currentUser && (
            <>
              <Link to="/profile" onClick={() => setMobileMenuOpen(false)}>
                👤 My Profile
              </Link>
              <Link to="/payment/history" onClick={() => setMobileMenuOpen(false)}>
                📜 Payment History
              </Link>
            </>
          )}
          <a href="/#download" onClick={() => setMobileMenuOpen(false)}>
            Download Game
          </a>
          {currentUser ? (
            <>
              {currentUser.role === 'admin' && (
                <Link to="/admin" onClick={() => setMobileMenuOpen(false)}>
                  🛡️ Admin Dashboard
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="ta-mobile-logout"
              >
                🚪 Logout ({currentUser.username})
              </button>
            </>
          ) : (
            <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="ta-mobile-login">
              🔑 Sign In
            </Link>
          )}
        </div>
      )}
    </header>
  )
}
