import { useState, useEffect, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Users, Package, CurrencyDollar,
  GameController, ArrowClockwise, WarningCircle,
  TrendUp, SignIn, Coins, CalendarBlank, ChartBar
} from '@phosphor-icons/react'
import {
  userService,
  itemService,
  paymentService,
  matchService,
  analyticsService
} from '@/services'
import './DashboardPage.css'

/* ── Sub-components ─────────────────────────────────────────── */
function StatCard({ label, value, subtitle, icon: Icon, color, trend }) {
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
        {trend && (
          <span className={`stat-change ${trend.isUp ? 'up' : 'down'}`}>
            {trend.isUp ? '+' : ''}{trend.value}%
          </span>
        )}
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
    paid:        { cls: 'badge-success', dot: 'var(--success)', label: 'Thành công' },
    success:     { cls: 'badge-success', dot: 'var(--success)', label: 'Thành công' },
    pending:     { cls: 'badge-warning', dot: 'var(--warning)', label: 'Chờ xử lý' },
    failed:      { cls: 'badge-error',   dot: 'var(--error)',   label: 'Thất bại' },
    cancelled:   { cls: 'badge-muted',   dot: 'var(--text-dim)', label: 'Đã hủy' },
    canceled:    { cls: 'badge-muted',   dot: 'var(--text-dim)', label: 'Đã hủy' },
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
  if (!v && v !== 0) return '0 VND'
  return `${Number(v).toLocaleString('vi-VN')} ${curr}`
}

const fmtShortNumber = (val) => {
  if (!val || val === 0) return '0'
  if (val >= 1000000) return `${(val / 1000000).toFixed(1).replace('.0', '')}M`
  if (val >= 1000) return `${(val / 1000).toFixed(0)}k`
  return String(val)
}

/* ── Page Component ─────────────────────────────────────────── */
export default function DashboardPage() {
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)

  // Bộ lọc biểu đồ: 'day' (14 ngày), 'month' (12 tháng), 'year' (các năm)
  const [timeframe, setTimeframe] = useState('month')
  // Chỉ số đo: 'revenue' (Doanh thu) hoặc 'logins' (Đăng nhập)
  const [metricType, setMetricType] = useState('revenue')
  const [hoveredIndex, setHoveredIndex] = useState(null)

  // Metrics
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalItems: 0,
    totalPayments: 0,
    totalMatches: 0,
  })

  // Analytics Overview (Doanh thu & DAU)
  const [analytics, setAnalytics] = useState({
    revenue: {
      today: 0,
      thisMonth: 0,
      lastMonth: 0,
      total: 0,
      totalTransactions: 0,
      growthPercent: 0,
    },
    users: {
      todayActiveUsers: 0,
      monthActiveUsers: 0,
      totalUsers: 0,
      newUsersToday: 0,
      newUsersThisMonth: 0,
    },
    currentYear: new Date().getFullYear(),
    dailyStats: [],
    monthlyStats: [],
    yearlyStats: [],
  })

  // Recent lists
  const [recentUsers, setRecentUsers] = useState([])
  const [recentPayments, setRecentPayments] = useState([])

  const fetchDashboardData = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)

    try {
      const [analyticsRes, usersRes, itemsRes, paymentsRes, matchesRes] = await Promise.allSettled([
        analyticsService.getOverview(),
        userService.getUsers({ page: 1, limit: 5 }),
        itemService.getItems(),
        paymentService.getPayments({ page: 1, limit: 5 }),
        matchService.getMatches({ page: 1, limit: 1 }),
      ])

      // 0. Analytics Overview
      if (analyticsRes.status === 'fulfilled' && analyticsRes.value) {
        setAnalytics(analyticsRes.value)
      }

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

      // 4. Matches
      let mTotal = 0
      if (matchesRes.status === 'fulfilled' && matchesRes.value) {
        const val = matchesRes.value
        mTotal = val.total ?? val.data?.length ?? 0
      }

      setStats({
        totalUsers: uTotal,
        totalItems: iTotal,
        totalPayments: pTotal,
        totalMatches: mTotal,
      })

      setRecentUsers(uList)
      setRecentPayments(pList)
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

  // 5 Thẻ KPI chính (đã loại bỏ Server Online theo yêu cầu)
  const statCardsData = [
    {
      label: 'Doanh thu hôm nay',
      value: fmtPrice(analytics.revenue?.today),
      subtitle: `Tháng này: ${fmtPrice(analytics.revenue?.thisMonth)}`,
      icon: Coins,
      color: 'green',
    },
    {
      label: 'Doanh thu tháng này',
      value: fmtPrice(analytics.revenue?.thisMonth),
      subtitle: `Tháng trước: ${fmtPrice(analytics.revenue?.lastMonth)}`,
      icon: TrendUp,
      color: 'amber',
    },
    {
      label: 'Đăng nhập hôm nay',
      value: `${(analytics.users?.todayActiveUsers ?? 0).toLocaleString()} người`,
      subtitle: `${(analytics.users?.monthActiveUsers ?? 0).toLocaleString()} người hoạt động tháng này`,
      icon: SignIn,
      color: 'purple',
    },
    {
      label: 'Tổng người dùng',
      value: (analytics.users?.totalUsers ?? stats.totalUsers).toLocaleString(),
      subtitle: `+${analytics.users?.newUsersToday ?? 0} tài khoản mới hôm nay`,
      icon: Users,
      color: 'blue',
    },
    {
      label: 'Trận đấu ghi nhận',
      value: stats.totalMatches.toLocaleString(),
      subtitle: 'Tổng lịch sử trận đấu',
      icon: GameController,
      color: 'rose',
    },
  ]

  // Chọn bộ dữ liệu theo Timeframe (Ngày, Tháng, Năm)
  const chartDataset = useMemo(() => {
    if (timeframe === 'day') {
      return analytics.dailyStats || []
    }
    if (timeframe === 'year') {
      return analytics.yearlyStats || []
    }
    // Mặc định là 'month' (12 tháng)
    return analytics.monthlyStats || []
  }, [timeframe, analytics])

  // Tính toán số liệu thống kê cho biểu đồ hiện tại
  const isRevenue = metricType === 'revenue'
  const values = chartDataset.map(d => (isRevenue ? d.revenue : d.logins))
  const maxVal = Math.max(...values, isRevenue ? 100000 : 10)
  const totalVal = values.reduce((sum, v) => sum + v, 0)
  const avgVal = values.length > 0 ? Math.round(totalVal / values.length) : 0

  // Tìm điểm cao nhất (Peak)
  const peakIndex = values.indexOf(Math.max(...values))
  const peakItem = chartDataset[peakIndex] || null

  // Y-axis 4 mốc: 100%, 75%, 50%, 25%, 0%
  const yTicks = [
    maxVal,
    Math.round(maxVal * 0.75),
    Math.round(maxVal * 0.5),
    Math.round(maxVal * 0.25),
    0
  ]

  return (
    <>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Tổng quan hệ thống, doanh số và người dùng TrollArena theo thời gian thực.</p>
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

      {/* KPI Stats Grid (5 thẻ cân đối) */}
      <div className="stats-grid">
        {statCardsData.map(s => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      {/* 📊 BIỂU ĐỒ DOANH SỐ & NGƯỜI DÙNG TÙY CHỈNH THEO NGÀY, THÁNG, NĂM */}
      <div className="analytics-trend-card">
        <div className="trend-header">
          <div className="trend-title-group">
            <h3>Biểu đồ Phân tích & Xu hướng</h3>
            <p>
              {timeframe === 'day' && 'Dữ liệu chi tiết 14 ngày gần nhất'}
              {timeframe === 'month' && `Dữ liệu 12 tháng trong năm ${analytics.currentYear || new Date().getFullYear()}`}
              {timeframe === 'year' && 'Dữ liệu tăng trưởng qua các năm'}
            </p>
          </div>

          <div className="trend-controls-wrapper">
            {/* Bộ chọn Ngày / Tháng / Năm */}
            <div className="trend-pill-group">
              <button
                className={`trend-pill-btn ${timeframe === 'day' ? 'active' : ''}`}
                onClick={() => setTimeframe('day')}
              >
                📅 Theo Ngày
              </button>
              <button
                className={`trend-pill-btn ${timeframe === 'month' ? 'active' : ''}`}
                onClick={() => setTimeframe('month')}
              >
                🗓️ Theo Tháng
              </button>
              <button
                className={`trend-pill-btn ${timeframe === 'year' ? 'active' : ''}`}
                onClick={() => setTimeframe('year')}
              >
                📈 Theo Năm
              </button>
            </div>

            {/* Bộ chọn Doanh thu / Đăng nhập */}
            <div className="trend-pill-group">
              <button
                className={`trend-pill-btn ${metricType === 'revenue' ? 'active revenue' : ''}`}
                onClick={() => setMetricType('revenue')}
              >
                💰 Doanh thu (VND)
              </button>
              <button
                className={`trend-pill-btn ${metricType === 'logins' ? 'active logins' : ''}`}
                onClick={() => setMetricType('logins')}
              >
                👥 Người đăng nhập
              </button>
            </div>
          </div>
        </div>

        {/* Chart Canvas Area */}
        <div className="chart-canvas-area">
          {/* Trục Y hiển thị mốc tiền / người */}
          <div className="chart-y-axis">
            {yTicks.map((t, i) => (
              <span key={i} className="chart-y-tick">
                {isRevenue ? fmtShortNumber(t) : t.toLocaleString()}
              </span>
            ))}
          </div>

          {/* Đường lưới ngang mờ */}
          <div className="chart-grid-lines">
            {yTicks.map((_, i) => (
              <div key={i} className="chart-grid-line" />
            ))}
          </div>

          {/* Các cột dữ liệu */}
          <div className="chart-bars-viewport">
            {chartDataset.length === 0 ? (
              <div style={{ textAlign: 'center', width: '100%', color: 'var(--text-dim)', alignSelf: 'center' }}>
                Đang tổng hợp dữ liệu thống kê...
              </div>
            ) : (
              chartDataset.map((d, index) => {
                const val = isRevenue ? d.revenue : d.logins
                const hasValue = val > 0
                const heightPercent = maxVal > 0 ? Math.max(hasValue ? 8 : 3, (val / maxVal) * 100) : 3
                const isHovered = hoveredIndex === index

                return (
                  <div
                    key={d.periodKey || d.label || index}
                    className="chart-bar-col"
                    onMouseEnter={() => setHoveredIndex(index)}
                    onMouseLeave={() => setHoveredIndex(null)}
                  >
                    {isHovered && (
                      <div className="chart-bar-tooltip">
                        <span className="tooltip-title">{d.label || d.shortLabel}</span>
                        <span className="tooltip-value" style={{ color: isRevenue ? '#34d399' : '#a78bfa' }}>
                          {isRevenue ? fmtPrice(val) : `${val.toLocaleString()} người chơi`}
                        </span>
                      </div>
                    )}
                    <div
                      className={`chart-bar-fill ${hasValue ? (isRevenue ? 'revenue' : 'logins') : 'empty'}`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Nhãn trục X bên dưới */}
        <div className="chart-x-axis">
          {chartDataset.map((d, index) => {
            const isHovered = hoveredIndex === index
            return (
              <div
                key={d.periodKey || d.shortLabel || index}
                className={`chart-x-label ${isHovered ? 'highlighted' : ''}`}
                title={d.label}
              >
                {d.shortLabel}
              </div>
            )
          })}
        </div>

        {/* 4 Hộp Tóm Tắt Chỉ Số Nổi Bật */}
        <div className="trend-summary-grid">
          <div className="trend-summary-box">
            <span className="trend-summary-box-label">Tổng trong kỳ ({chartDataset.length} mốc)</span>
            <span className="trend-summary-box-value" style={{ color: isRevenue ? 'var(--success)' : 'var(--secondary)' }}>
              {isRevenue ? fmtPrice(totalVal) : `${totalVal.toLocaleString()} lượt`}
            </span>
            <span className="trend-summary-box-sub">
              {timeframe === 'day' ? '14 ngày gần nhất' : timeframe === 'month' ? '12 tháng năm nay' : 'Theo từng năm'}
            </span>
          </div>

          <div className="trend-summary-box">
            <span className="trend-summary-box-label">Trung bình mỗi mốc</span>
            <span className="trend-summary-box-value">
              {isRevenue ? fmtPrice(avgVal) : `${avgVal.toLocaleString()} người/mốc`}
            </span>
            <span className="trend-summary-box-sub">
              {timeframe === 'day' ? 'Mỗi ngày' : timeframe === 'month' ? 'Mỗi tháng' : 'Mỗi năm'}
            </span>
          </div>

          <div className="trend-summary-box">
            <span className="trend-summary-box-label">Mốc cao nhất (Peak)</span>
            <span className="trend-summary-box-value font-bold" style={{ color: 'var(--warning)' }}>
              {peakItem ? (isRevenue ? fmtPrice(peakItem.revenue) : `${peakItem.logins.toLocaleString()} người`) : '—'}
            </span>
            <span className="trend-summary-box-sub">
              {peakItem ? (peakItem.label || peakItem.shortLabel) : 'Chưa ghi nhận'}
            </span>
          </div>

          <div className="trend-summary-box">
            <span className="trend-summary-box-label">Doanh thu toàn thời gian</span>
            <span className="trend-summary-box-value font-bold text-success">
              {fmtPrice(analytics.revenue?.total)}
            </span>
            <span className="trend-summary-box-sub">
              {analytics.revenue?.totalTransactions || stats.totalPayments} giao dịch hoàn tất
            </span>
          </div>
        </div>
      </div>

      {/* Danh sách người dùng mới nhất (Full width rộng rãi, không còn cột server che khuất) */}
      <div className="table-container" style={{ marginTop: 20 }}>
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
                            <div className="user-row-email">@{username}{u.email ? ` • ${u.email}` : ''}</div>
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

      {/* Giao dịch nạp tiền gần đây */}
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
