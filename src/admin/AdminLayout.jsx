import { useState, useEffect, useCallback } from 'react'
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom'
import authService from '@/services/authService'
import {
  House, Users, Tag, Package, CurrencyDollar,
  GameController, Desktop, AppWindow, MapTrifold,
  Bell, MagnifyingGlass, List, X, SignOut,
  ChartLine, ShieldCheck, ArrowClockwise
} from '@phosphor-icons/react'
import { ToastProvider } from '@/context/ToastContext'
import './admin.css'

/* ── Navigation config ────────────────────────────────────── */
const NAV_SECTIONS = [
  {
    label: 'Tổng quan',
    items: [
      { label: 'Dashboard',      to: '/admin',              icon: House,          exact: true },
    ]
  },
  {
    label: 'Quản lý',
    items: [
      { label: 'Người dùng',     to: '/admin/users',        icon: Users },
      { label: 'Danh mục',       to: '/admin/categories',   icon: Tag },
      { label: 'Vật phẩm',       to: '/admin/items',        icon: Package },
      { label: 'Bản đồ',         to: '/admin/maps',         icon: MapTrifold },
    ]
  },
  {
    label: 'Game',
    items: [
      { label: 'Game Servers',   to: '/admin/game-servers', icon: Desktop },
      { label: 'Điều khiển server', to: '/admin/server-control', icon: ShieldCheck, adminOnly: true },
      { label: 'Trận đấu',       to: '/admin/matches',      icon: GameController },
      { label: 'App Versions',   to: '/admin/app-versions', icon: AppWindow },
    ]
  },
  {
    label: 'Tài chính',
    items: [
      { label: 'Giao dịch',      to: '/admin/transactions', icon: CurrencyDollar },
    ]
  }
]

/* ── Helpers ─────────────────────────────────────────────── */
function isActive(pathname, to, exact) {
  if (exact) return pathname === to || pathname === to + '/'
  return pathname.startsWith(to)
}

/* ── Sidebar component ───────────────────────────────────── */
function Sidebar({ collapsed, mobileOpen, onClose }) {
  const location = useLocation()
  const navigate = useNavigate()
  const currentUser = authService.getCurrentUser()

  // Close mobile sidebar on route change
  useEffect(() => { onClose() }, [location.pathname]) // eslint-disable-line

  const sidebarClass = [
    'admin-sidebar',
    collapsed && !mobileOpen ? 'collapsed' : '',
    mobileOpen ? 'mobile-open' : '',
  ].filter(Boolean).join(' ')

  async function handleLogout() {
    try {
      await authService.logout()
    } finally {
      navigate('/login', { replace: true })
    }
  }

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="sidebar-backdrop visible"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={sidebarClass} aria-label="Admin navigation">
        {/* Logo */}
        <NavLink to="/admin" className="sidebar-logo" onClick={onClose}>
          <div className="sidebar-logo-icon" aria-hidden="true">
            <ShieldCheck size={20} weight="fill" />
          </div>
          <div className="sidebar-logo-text">
            <span className="brand">TrollArena</span>
            <span className="subtitle">Admin Panel</span>
          </div>
        </NavLink>

        {/* Nav */}
        <nav className="sidebar-nav">
          {NAV_SECTIONS.map(section => (
            <div key={section.label} className="nav-section">
              <div className="nav-section-label" aria-hidden="true">
                {section.label}
              </div>
              {section.items.filter(item => !item.adminOnly || currentUser?.role?.toLowerCase() === 'admin').map(item => {
                const Icon = item.icon
                const active = isActive(location.pathname, item.to, item.exact)
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.exact}
                    className={`nav-item ${active ? 'active' : ''}`}
                  >
                    <span className="nav-item-icon" aria-hidden="true">
                      <Icon size={19} weight={active ? 'fill' : 'regular'} />
                    </span>
                    <span className="nav-item-label">{item.label}</span>
                    {item.badge && (
                      <span className="nav-badge" aria-label={`${item.badge} thông báo`}>
                        {item.badge}
                      </span>
                    )}
                    {/* Tooltip khi sidebar collapsed */}
                    <span className="nav-tooltip" aria-hidden="true">{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        {/* Footer — user info + logout */}
        <div className="sidebar-footer">
          {currentUser && (
            <div className="sidebar-user-info">
              <div
                className="sidebar-user-avatar"
                style={{
                  background: `linear-gradient(135deg, hsl(${Math.abs((currentUser.username || '').charCodeAt(0) * 37) % 360},70%,45%), hsl(${Math.abs((currentUser.username || '').charCodeAt(0) * 37 + 60) % 360},70%,55%))`,
                }}
              >
                {(currentUser.display_name || currentUser.username || 'A')[0].toUpperCase()}
              </div>
              <div className="sidebar-user-text">
                <div className="sidebar-user-name">{currentUser.display_name || currentUser.username}</div>
                <div className="sidebar-user-role">{currentUser.role || 'admin'}</div>
              </div>
            </div>
          )}
          <button
            className="nav-item"
            onClick={handleLogout}
            aria-label="Đăng xuất"
          >
            <span className="nav-item-icon" aria-hidden="true"><SignOut size={19} /></span>
            <span className="nav-item-label">Đăng xuất</span>
            <span className="nav-tooltip" aria-hidden="true">Đăng xuất</span>
          </button>
        </div>
      </aside>
    </>
  )
}

/* ── AdminLayout ─────────────────────────────────────────── */
export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  // Detect screen size — auto collapse on tablet
  useEffect(() => {
    function handleResize() {
      const w = window.innerWidth
      if (w < 768) {
        setCollapsed(false) // Let mobile drawer handle it
      } else if (w < 1024) {
        setCollapsed(true)
      }
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Close mobile sidebar on Escape
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') setMobileOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Prevent body scroll when mobile sidebar open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  function handleToggle() {
    if (window.innerWidth < 768) {
      setMobileOpen(o => !o)
    } else {
      setCollapsed(c => !c)
    }
  }

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768
  const mainClass = [
    'admin-main',
    collapsed && !isMobile ? 'sidebar-collapsed' : '',
  ].filter(Boolean).join(' ')

  return (
    <ToastProvider>
      <div className="admin-root">
        <div className="admin-layout">
          {/* Sidebar */}
          <Sidebar
            collapsed={collapsed}
            mobileOpen={mobileOpen}
            onClose={() => setMobileOpen(false)}
          />

          {/* Main */}
          <div className={mainClass}>
            {/* Header */}
            <header className="admin-header">
              <button
                className="header-toggle-btn"
                onClick={handleToggle}
                aria-label={mobileOpen ? 'Đóng menu' : collapsed ? 'Mở rộng sidebar' : 'Thu nhỏ sidebar'}
                aria-expanded={mobileOpen || !collapsed}
              >
                {mobileOpen ? <X size={17} /> : <List size={17} />}
              </button>

              <div className="header-search">
                <MagnifyingGlass className="header-search-icon" size={15} aria-hidden="true" />
                <input
                  className="header-search-input"
                  type="search"
                  placeholder="Tìm kiếm..."
                  aria-label="Tìm kiếm trong admin"
                />
              </div>

              <div className="header-actions">
                <button className="header-action-btn" aria-label="Thông báo">
                  <Bell size={18} />
                  <span className="notif-dot" aria-hidden="true" />
                </button>
                <button className="header-action-btn" aria-label="Phân tích">
                  <ChartLine size={18} />
                </button>

                <div className="header-divider" aria-hidden="true" />

                <div
                  className="header-user"
                  role="button"
                  tabIndex={0}
                  aria-label="Menu tài khoản"
                  onKeyDown={e => e.key === 'Enter' && e.currentTarget.click()}
                >
                  <div className="header-avatar" aria-hidden="true">A</div>
                  <div className="header-user-info">
                    <span className="header-user-name">Admin</span>
                    <span className="header-user-role">Super Admin</span>
                  </div>
                </div>
              </div>
            </header>

            {/* Page content — Outlet renders sub-pages */}
            <main className="admin-content" id="main-content">
              <Outlet />
            </main>
          </div>
        </div>
      </div>
    </ToastProvider>
  )
}
