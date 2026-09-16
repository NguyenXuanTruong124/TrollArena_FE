import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Users, Package, CurrencyDollar, Desktop,
  GameController, ArrowClockwise, WarningCircle,
  Eye
} from '@phosphor-icons/react'
import {
  userService,
  itemService,
  paymentService,
  gameServerService,
  matchService
} from '@/services'
import './DashboardPage.css'

/* ── Sub-components ─────────────────────────────────────────── */
function StatCard({ label, value, subtitle, icon: Icon, color }) {
  return (
    <div className="stat-card">
      <div className="stat-card-header">
        <span className="stat-card-label">{label}</span>
        <span className={`stat-card-icon ${color}`} aria-hidden="true">
          <Icon size={20} weight="fill" />
        </span>
      </div>
      <div className="stat-card-value">{value}</div>
      <div className="stat-card-meta">
        <span style={{ color: 'var(--text-dim)', fontSize: 11.5 }}>{subtitle}</span>
      </div>
    </div>
  )
}

function StatusBadge({ status }) {
  const s = status?.toLowerCase()
  const map = {
    active:      { cls: 'badge-success', dot: 'var(--success)', label: 'Hoạt động' },
    inactive:    { cls: 'badge-muted',   dot: 'var(--text-dim)',label: 'Vô hiệu' },
    banned:      { cls: 'badge-error',   dot: 'var(--error)',   label: 'Bị cấm' },
    completed:   { cls: 'badge-success', dot: 'var(--success)', label: 'Thành công' },
    success:     { cls: 'badge-success', dot: 'var(--success)', label: 'Thành công' },
    pending:     { cls: 'badge-warning', dot: 'var(--warning)', label: 'Chờ xử lý' },
    failed:      { cls: 'badge-error',   dot: 'var(--error)',   label: 'Thất bại' },
    online:      { cls: 'badge-success', dot: 'var(--success)', label: 'Online' },
    offline:     { cls: 'badge-muted',   dot: 'var(--text-dim)',label: 'Offline' },
    maintenance: { cls: 'badge-warning', dot: 'var(--warning)', label: 'Bảo trì' },
  }
  const cfg = map[s] || { cls: 'badge-muted', dot: 'var(--text-dim)', label: status || 'Khác' }
  return (
    <span className={`badge ${cfg.cls}`}>
      <span className="badge-dot" style={{ background: cfg.dot }} aria-hidden="true" />
      {cfg.label}
    </span>
  )
}

function getAvatarGradient(id = '') {
  const str = String(id)
  const h1 = Math.abs((str.charCodeAt(0) || 65) * 37 + (str.charCodeAt(1) || 88) * 13) % 360
  const h2 = (h1 + 60) % 360
  return `linear-gradient(135deg, hsl(${h1},70%,45%), hsl(${h2},70%,55%))`
}

const fmtPrice = (v, curr = 'VND') => {
  if (!v && v !== 0) return '—'
  return `${Number(v).toLocaleString('vi-VN')} ${curr}`
}

/* ── Page Component ─────────────────────────────────────────── */
export default function DashboardPage() {
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)

  // Metrics
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalItems: 0,
    totalPayments: 0,
    totalServers: 0,
    onlineServers: 0,
    totalPlayers: 0,
    totalMatches: 0,
  })

  // Recent lists
  const [recentUsers, setRecentUsers] = useState([])
  const [recentServers, setRecentServers] = useState([])
  const [recentPayments, setRecentPayments] = useState([])

  const fetchDashboardData = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)

    try {
      const [usersRes, itemsRes, paymentsRes, serversRes, matchesRes] = await Promise.allSettled([
        userService.getUsers({ page: 1, limit: 5 }),
        itemService.getItems(),
        paymentService.getPayments({ page: 1, limit: 5 }),
        gameServerService.getGameServers({ page: 1, limit: 20 }),
        matchService.getMatches({ page: 1, limit: 1 }),
      ])

      // 1. Users
      let uTotal = 0
      let uList = []
      if (usersRes.status === 'fulfilled' && usersRes.value) {
        const val = usersRes.value
        uTotal = val.total ?? val.data?.length ?? 0
        uList = val.data || (Array.isArray(val) ? val.slice(0, 5) : [])
      }

      // 2. Items
      let iTotal = 0
      if (itemsRes.status === 'fulfilled' && itemsRes.value) {
        const val = itemsRes.value
        iTotal = val.total ?? val.data?.length ?? (Array.isArray(val) ? val.length : 0)
      }

      // 3. Payments
      let pTotal = 0
      let pList = []
      if (paymentsRes.status === 'fulfilled' && paymentsRes.value) {
        const val = paymentsRes.value
        pTotal = val.total ?? val.data?.length ?? 0
        pList = val.data || (Array.isArray(val) ? val.slice(0, 5) : [])
      }

      // 4. Game Servers
      let sList = []
      let sTotal = 0
      let sOnline = 0
      let sPlayers = 0
      if (serversRes.status === 'fulfilled' && serversRes.value) {
        const val = serversRes.value
        const allServers = val.data || (Array.isArray(val) ? val : [])
        sTotal = val.total ?? allServers.length
        sOnline = allServers.filter(s => s.status === 'online').length
        sPlayers = allServers.reduce((acc, s) => acc + (s.currentPlayers ?? s.current_players ?? 0), 0)
        sList = allServers.slice(0, 4)
      }

      // 5. Matches
      let mTotal = 0
      if (matchesRes.status === 'fulfilled' && matchesRes.value) {
        const val = matchesRes.value
        mTotal = val.total ?? val.data?.length ?? 0
      }

      setStats({
        totalUsers: uTotal,
        totalItems: iTotal,
        totalPayments: pTotal,
        totalServers: sTotal,
        onlineServers: sOnline,
        totalPlayers: sPlayers,
        totalMatches: mTotal,
      })

      setRecentUsers(uList)
      setRecentPayments(pList)
      setRecentServers(sList)
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu Dashboard:', err)
      setErrorMsg('Không thể tải dữ liệu tổng quan từ hệ thống.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  const statCardsData = [
    {
      label: 'Tổng người dùng',
      value: stats.totalUsers.toLocaleString(),
      subtitle: 'Tài khoản người chơi',
      icon: Users,
      color: 'purple',
    },
    {
      label: 'Vật phẩm hiện có',
      value: stats.totalItems.toLocaleString(),
      subtitle: 'Skin, trang phục, vũ khí',
      icon: Package,
      color: 'blue',
    },
    {
      label: 'Giao dịch nạp tiền',
      value: stats.totalPayments.toLocaleString(),
      subtitle: 'Tổng số đơn nạp thẻ/Gems',
      icon: CurrencyDollar,
      color: 'green',
    },
    {
      label: 'Server Online',
      value: `${stats.onlineServers} / ${stats.totalServers}`,
      subtitle: `${stats.totalPlayers.toLocaleString()} người đang trong trận`,
      icon: Desktop,
      color: 'amber',
    },
    {
      label: 'Trận đấu ghi nhận',
      value: stats.totalMatches.toLocaleString(),
      subtitle: 'Tổng lịch sử trận đấu',
      icon: GameController,
      color: 'rose',
    },
  ]

  return (
    <>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Chào mừng trở lại! Đây là tổng quan hệ thống TrollArena theo thời gian thực.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-ghost btn-sm" onClick={fetchDashboardData} disabled={loading}>
            <ArrowClockwise size={14} className={loading ? 'spin' : ''} aria-hidden="true" /> Làm mới
          </button>
          <Link to="/admin/users" className="btn btn-primary btn-sm">
            <Users size={14} aria-hidden="true" /> Quản lý người dùng
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          <WarningCircle size={18} weight="fill" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="stats-grid">
        {statCardsData.map(s => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      {/* Two-column layout: Recent users + Server status */}
      <div className="dashboard-grid">
        {/* Recent users */}
        <div className="table-container">
          <div className="table-toolbar">
            <div className="table-toolbar-left">
              <span className="table-title">Người dùng mới nhất</span>
              <span className="table-count">{recentUsers.length}</span>
            </div>
            <div className="table-toolbar-right">
              <Link to="/admin/users" className="btn btn-ghost btn-sm">Xem tất cả</Link>
            </div>
          </div>
          <div className="table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Người dùng</th>
                  <th>Role</th>
                  <th>Trạng thái</th>
                  <th>Ngày tham gia</th>
                </tr>
              </thead>
              <tbody>
                {loading && recentUsers.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                      <ArrowClockwise size={20} className="spin" style={{ marginBottom: 6 }} />
                      <div>Đang tải danh sách người dùng...</div>
                    </td>
                  </tr>
                ) : recentUsers.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                      Chưa có người dùng nào.
                    </td>
                  </tr>
                ) : (
                  recentUsers.map(u => {
                    const name = u.display_name || u.displayName || u.username || 'Người chơi'
                    const username = u.username || 'user'
                    const role = u.role || 'Player'
                    const status = u.status || (u.isActive === false ? 'InActive' : 'Active')
                    const joined = u.created_at || u.createdAt

                    return (
                      <tr key={u.id || username}>
                        <td>
                          <div className="user-row-avatar">
                            <div
                              className="user-avatar-circle"
                              style={{ background: getAvatarGradient(u.id || username) }}
                              aria-hidden="true"
                            >
                              {name[0]?.toUpperCase() || 'U'}
                            </div>
                            <div>
                              <div className="user-row-name">{name}</div>
                              <div className="user-row-email">@{username}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-purple" style={{ textTransform: 'capitalize' }}>
                            {role}
                          </span>
                        </td>
                        <td><StatusBadge status={status} /></td>
                        <td className="text-muted text-sm">
                          {joined ? new Date(joined).toLocaleDateString('vi-VN') : '—'}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Server status */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Trạng thái Server</span>
            <span className="badge badge-success">
              <span className="badge-dot" style={{ background: 'var(--success)' }} aria-hidden="true" />
              {stats.onlineServers}/{stats.totalServers} Online
            </span>
          </div>

          {loading && recentServers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
              <ArrowClockwise size={20} className="spin" style={{ marginBottom: 6 }} />
              <div>Đang kiểm tra server...</div>
            </div>
          ) : recentServers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
              Chưa có máy chủ nào được thêm.
            </div>
          ) : (
            recentServers.map(sv => {
              const currentP = sv.currentPlayers ?? sv.current_players ?? 0
              const maxP = sv.maxPlayers ?? sv.max_players ?? 4
              const load = maxP > 0 ? currentP / maxP : 0
              const loadColor = load > 0.8 ? 'var(--error)' : load > 0.5 ? 'var(--warning)' : 'var(--primary)'
              const ip = sv.ipAddress || sv.ip_address || '0.0.0.0'

              return (
                <div key={sv.id || ip} className="server-list-item">
                  <div className="server-item-header">
                    <div>
                      <div className="server-name" style={{ textTransform: 'uppercase' }}>
                        {sv.region || 'GLOBAL'} SERVER
                      </div>
                      <div className="server-detail">
                        {ip}:{sv.port} · v{sv.serverVersion || sv.server_version || '1.0.0'}
                      </div>
                    </div>
                    <StatusBadge status={sv.status} />
                  </div>
                  {sv.status === 'online' && (
                    <div className="server-load-bar">
                      <div className="server-load-meta">
                        <span>{currentP} / {maxP} người chơi</span>
                        <span style={{ color: loadColor, fontWeight: 700 }}>{Math.round(load * 100)}%</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${Math.min(100, load * 100)}%`, background: loadColor }} />
                      </div>
                    </div>
                  )}
                </div>
              )
            })
          )}

          <div style={{ padding: '10px var(--sp-4)', borderTop: '1px solid var(--divider)', textAlign: 'center' }}>
            <Link to="/admin/game-servers" className="btn btn-ghost btn-sm" style={{ width: '100%' }}>
              Xem tất cả máy chủ ({stats.totalServers})
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="table-container" style={{ marginTop: 20 }}>
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <span className="table-title">Giao dịch nạp tiền gần đây</span>
            <span className="table-count">{recentPayments.length}</span>
          </div>
          <div className="table-toolbar-right">
            <Link to="/admin/transactions" className="btn btn-ghost btn-sm">Xem tất cả</Link>
          </div>
        </div>
        <div className="table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Mã GD Cổng</th>
                <th>Người dùng</th>
                <th>Số tiền</th>
                <th>Gems nhận</th>
                <th>Trạng thái</th>
                <th>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {loading && recentPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    <ArrowClockwise size={20} className="spin" style={{ marginBottom: 6 }} />
                    <div>Đang tải giao dịch...</div>
                  </td>
                </tr>
              ) : recentPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Chưa có giao dịch nào được ghi nhận.
                  </td>
                </tr>
              ) : (
                recentPayments.map(t => {
                  const txnId = t.gateway_transaction_id || t.id?.slice(0, 12) || 'TXN-—'
                  const userName = t.users?.display_name || t.users?.username || '—'
                  const username = t.users?.username ? `@${t.users.username}` : ''
                  const amount = fmtPrice(t.amount, t.fiat_currency)
                  const gems = t.gem_amount || 0
                  const time = t.created_at ? new Date(t.created_at).toLocaleString('vi-VN') : '—'

                  return (
                    <tr key={t.id}>
                      <td className="mono text-sm text-muted">{txnId}</td>
                      <td className="font-medium">
                        <div>{userName}</div>
                        {username && <div style={{ fontSize: 11, color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>{username}</div>}
                      </td>
                      <td className="mono font-bold text-success">+{amount}</td>
                      <td>
                        <span className="badge badge-purple" style={{ fontFamily: 'var(--mono)', fontWeight: 700 }}>
                          💎 +{gems.toLocaleString()} Gems
                        </span>
                      </td>
                      <td><StatusBadge status={t.status} /></td>
                      <td className="text-dim text-sm">{time}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
