import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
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
    active:      { cls: 'badge-success', dot: 'var(--success)', label: 'Active' },
    inactive:    { cls: 'badge-muted',   dot: 'var(--text-dim)',label: 'Disabled' },
    banned:      { cls: 'badge-error',   dot: 'var(--error)',   label: 'Banned' },
    completed:   { cls: 'badge-success', dot: 'var(--success)', label: 'Success' },
    paid:        { cls: 'badge-success', dot: 'var(--success)', label: 'Success' },
    success:     { cls: 'badge-success', dot: 'var(--success)', label: 'Success' },
    pending:     { cls: 'badge-warning', dot: 'var(--warning)', label: 'Pending' },
    failed:      { cls: 'badge-error',   dot: 'var(--error)',   label: 'Failed' },
    cancelled:   { cls: 'badge-muted',   dot: 'var(--text-dim)', label: 'Cancelled' },
    canceled:    { cls: 'badge-muted',   dot: 'var(--text-dim)', label: 'Cancelled' },
  }
  const cfg = map[s] || { cls: 'badge-muted', dot: 'var(--text-dim)', label: status || 'Other' }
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
  if (val >= 1000000000) return `${(val / 1000000000).toFixed(1).replace('.0', '')}B`
  if (val >= 1000000) return `${(val / 1000000).toFixed(1).replace('.0', '')}M`
  if (val >= 1000) return `${(val / 1000).toFixed(0)}k`
  return String(val)
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)

  const [timeframe, setTimeframe] = useState('month')
  const [metricType, setMetricType] = useState('revenue')
  const [hoveredIndex, setHoveredIndex] = useState(null)
  const [isDraggingChart, setIsDraggingChart] = useState(false)
  const chartScrollRef = useRef(null)
  const chartDragRef = useRef({ active: false, startX: 0, startScrollLeft: 0 })

  const [stats, setStats] = useState({
    totalUsers: 0,
    totalItems: 0,
    totalPayments: 0,
    totalMatches: 0,
  })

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

      if (analyticsRes.status === 'fulfilled' && analyticsRes.value) {
        setAnalytics(analyticsRes.value)
      }

      let uTotal = 0
      let uList = []
      if (usersRes.status === 'fulfilled' && usersRes.value) {
        const val = usersRes.value
        uTotal = val.total ?? val.data?.length ?? 0
        uList = val.data || (Array.isArray(val) ? val.slice(0, 5) : [])
      }

      let iTotal = 0
      if (itemsRes.status === 'fulfilled' && itemsRes.value) {
        const val = itemsRes.value
        iTotal = val.total ?? val.data?.length ?? (Array.isArray(val) ? val.length : 0)
      }

      let pTotal = 0
      let pList = []
      if (paymentsRes.status === 'fulfilled' && paymentsRes.value) {
        const val = paymentsRes.value
        pTotal = val.total ?? val.data?.length ?? 0
        pList = val.data || (Array.isArray(val) ? val.slice(0, 5) : [])
      }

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
      console.error('Error loading Dashboard data:', err)
      setErrorMsg('Cannot load overview data from system.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  const growthVal = analytics.revenue?.growthPercent
  const monthlyTrend =
    typeof growthVal === 'number' && !Number.isNaN(growthVal)
      ? { value: growthVal, isUp: growthVal >= 0 }
      : null

  const dauCount = analytics.users?.todayActiveUsers ?? 0

  const statCardsData = [
    {
      label: 'Monthly Gross Revenue',
      value: fmtPrice(analytics.revenue?.thisMonth),
      subtitle: `Today: ${fmtPrice(analytics.revenue?.today)} · Prior month: ${fmtPrice(analytics.revenue?.lastMonth)}`,
      trend: monthlyTrend,
      icon: Coins,
      color: 'green',
    },
    {
      label: 'Active Users (DAU)',
      value: `${dauCount.toLocaleString()} ${dauCount === 1 ? 'player' : 'players'}`,
      subtitle: `${(analytics.users?.monthActiveUsers ?? 0).toLocaleString()} MAU this month`,
      icon: SignIn,
      color: 'purple',
    },
    {
      label: 'Registered Users',
      value: (analytics.users?.totalUsers ?? stats.totalUsers).toLocaleString(),
      subtitle: `+${analytics.users?.newUsersToday ?? 0} today`,
      icon: Users,
      color: 'blue',
    },
    {
      label: 'Recorded Matches',
      value: stats.totalMatches.toLocaleString(),
      subtitle: 'Completed matches',
      icon: GameController,
      color: 'rose',
    },
  ]

  const chartDataset = useMemo(() => {
    if (timeframe === 'day') {
      return analytics.dailyStats || []
    }
    if (timeframe === 'year') {
      return analytics.yearlyStats || []
    }
    return analytics.monthlyStats || []
  }, [timeframe, analytics])

  const isRevenue = metricType === 'revenue'
  const values = chartDataset.map(d => (isRevenue ? d.revenue : d.logins))
  const maxVal = Math.max(...values, isRevenue ? 100000 : 10)
  const totalVal = values.reduce((sum, v) => sum + v, 0)
  const avgVal = values.length > 0 ? Math.round(totalVal / values.length) : 0

  const peakIndex = values.indexOf(Math.max(...values))
  const peakItem = chartDataset[peakIndex] || null

  const isScrollableChart = timeframe === 'day' && chartDataset.length > 14
  const currentMonthLabel = new Date().toLocaleString('en-US', { month: 'short', year: 'numeric' })

  useEffect(() => {
    const el = chartScrollRef.current
    if (!el) return
    if (isScrollableChart) {
      const todayDay = new Date().getDate()
      if (todayDay > 14) {
        el.scrollLeft = Math.max(0, (todayDay - 14) * 64)
      } else {
        el.scrollLeft = 0
      }
    } else {
      el.scrollLeft = 0
    }
  }, [timeframe, chartDataset.length, isScrollableChart])

  const handleChartMouseDown = (e) => {
    if (!isScrollableChart || e.button !== 0) return
    const el = chartScrollRef.current
    if (!el) return
    chartDragRef.current = {
      active: true,
      startX: e.pageX,
      startScrollLeft: el.scrollLeft,
    }
    setIsDraggingChart(true)
  }

  const handleChartMouseMove = (e) => {
    if (!chartDragRef.current.active) return
    const el = chartScrollRef.current
    if (!el) return
    e.preventDefault()
    const walk = e.pageX - chartDragRef.current.startX
    el.scrollLeft = chartDragRef.current.startScrollLeft - walk
  }

  const stopChartDrag = () => {
    if (!chartDragRef.current.active) return
    chartDragRef.current.active = false
    setIsDraggingChart(false)
  }

  const yTicks = [
    maxVal,
    Math.round(maxVal * 0.75),
    Math.round(maxVal * 0.5),
    Math.round(maxVal * 0.25),
    0
  ]

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Real-time system overview, sales, and TrollArena users.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-ghost btn-sm" onClick={fetchDashboardData} disabled={loading}>
            <ArrowClockwise size={14} className={loading ? 'spin' : ''} aria-hidden="true" /> Refresh
          </button>
          <Link to="/admin/users" className="btn btn-primary btn-sm">
            <Users size={14} aria-hidden="true" /> Manage Users
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          <WarningCircle size={18} weight="fill" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="stats-grid">
        {statCardsData.map(s => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      <div className="analytics-trend-card">
        <div className="trend-header">
          <div className="trend-title-group">
            <h3>Financial &amp; Activity Trend</h3>
            <p>
              {timeframe === 'day' && `Daily breakdown for ${currentMonthLabel} · Drag horizontally to scroll · Settled PayOS top-ups only`}
              {timeframe === 'month' && `FY ${analytics.currentYear || new Date().getFullYear()} · Recognized from settled PayOS top-ups only`}
              {timeframe === 'year' && 'Annual overview · Recognized from settled PayOS top-ups only'}
            </p>
          </div>

          <div className="trend-controls-wrapper">
            <div className="trend-pill-group">
              <button
                className={`trend-pill-btn ${timeframe === 'day' ? 'active' : ''}`}
                onClick={() => setTimeframe('day')}
              >
                Daily
              </button>
              <button
                className={`trend-pill-btn ${timeframe === 'month' ? 'active' : ''}`}
                onClick={() => setTimeframe('month')}
              >
                Monthly
              </button>
              <button
                className={`trend-pill-btn ${timeframe === 'year' ? 'active' : ''}`}
                onClick={() => setTimeframe('year')}
              >
                Annual
              </button>
            </div>

            <div className="trend-pill-group">
              <button
                className={`trend-pill-btn ${metricType === 'revenue' ? 'active revenue' : ''}`}
                onClick={() => setMetricType('revenue')}
              >
                Gross Revenue (VND)
              </button>
              <button
                className={`trend-pill-btn ${metricType === 'logins' ? 'active logins' : ''}`}
                onClick={() => setMetricType('logins')}
              >
                Active Users
              </button>
            </div>
          </div>
        </div>

        <div className="chart-scroll-layout">
          <div className="chart-y-axis-fixed">
            {yTicks.map((t, i) => (
              <span key={i} className="chart-y-tick">
                {isRevenue ? fmtShortNumber(t) : t.toLocaleString()}
              </span>
            ))}
          </div>

          <div
            ref={chartScrollRef}
            className={`chart-scroll-viewport ${isScrollableChart ? 'scrollable' : ''} ${isDraggingChart ? 'dragging' : ''}`}
            onMouseDown={handleChartMouseDown}
            onMouseMove={handleChartMouseMove}
            onMouseUp={stopChartDrag}
            onMouseLeave={stopChartDrag}
          >
            <div
              className="chart-scroll-inner"
              style={isScrollableChart ? { width: `${chartDataset.length * 64}px` } : undefined}
            >
              <div className="chart-bars-area">
                <div className="chart-grid-lines">
                  {yTicks.map((_, i) => (
                    <div key={i} className="chart-grid-line" />
                  ))}
                </div>

                <div className="chart-bars-viewport">
                  {chartDataset.length === 0 ? (
                    <div style={{ textAlign: 'center', width: '100%', color: 'var(--text-dim)', alignSelf: 'center' }}>
                      Aggregating statistical data...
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
                          {isHovered && !isDraggingChart && (
                            <div className="chart-bar-tooltip">
                              <span className="tooltip-title">{d.label || d.shortLabel}</span>
                              <span className="tooltip-value" style={{ color: isRevenue ? '#34d399' : '#a78bfa' }}>
                                {isRevenue ? fmtPrice(val) : `${val.toLocaleString()} players`}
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
            </div>
          </div>
        </div>

        <div className="trend-summary-grid">
          <div className="trend-summary-box">
            <span className="trend-summary-box-label">
              {isRevenue
                ? timeframe === 'day'
                  ? "Today's Revenue"
                  : timeframe === 'month'
                    ? `This Month's Revenue (${currentMonthLabel})`
                    : `This Year's Revenue (${analytics.currentYear || new Date().getFullYear()})`
                : timeframe === 'day'
                  ? "Today's Active Users"
                  : timeframe === 'month'
                    ? `This Month's Active Users (${currentMonthLabel})`
                    : `This Year's Active Users (${analytics.currentYear || new Date().getFullYear()})`}
            </span>
            <span className="trend-summary-box-value" style={{ color: isRevenue ? 'var(--success)' : 'var(--secondary)' }}>
              {isRevenue
                ? fmtPrice(
                    timeframe === 'day'
                      ? analytics.revenue?.today
                      : timeframe === 'month'
                        ? analytics.revenue?.thisMonth
                        : totalVal
                  )
                : (() => {
                    const currentActive =
                      timeframe === 'day'
                        ? (analytics.users?.todayActiveUsers ?? 0)
                        : timeframe === 'month'
                          ? (analytics.users?.monthActiveUsers ?? 0)
                          : totalVal
                    return `${currentActive.toLocaleString()} ${currentActive === 1 ? 'player' : 'players'}`
                  })()}
            </span>
            <span className="trend-summary-box-sub">
              {timeframe === 'day'
                ? new Date().toLocaleDateString('en-GB')
                : timeframe === 'month'
                  ? 'Settled PayOS top-ups this month'
                  : 'Settled PayOS top-ups this year'}
            </span>
          </div>

          <div className="trend-summary-box">
            <span className="trend-summary-box-label">
              {timeframe === 'day' ? 'Highest Day' : timeframe === 'month' ? 'Highest Month' : 'Highest Year'}
            </span>
            <span className="trend-summary-box-value font-bold" style={{ color: 'var(--warning)' }}>
              {peakItem
                ? isRevenue
                  ? fmtPrice(peakItem.revenue)
                  : `${peakItem.logins.toLocaleString()} ${peakItem.logins === 1 ? 'player' : 'players'}`
                : '—'}
            </span>
            <span className="trend-summary-box-sub">
              {peakItem ? (peakItem.label || peakItem.shortLabel) : 'None recorded'}
            </span>
          </div>

          <div className="trend-summary-box">
            <span className="trend-summary-box-label">Total Revenue (All Time)</span>
            <span className="trend-summary-box-value font-bold text-success">
              {fmtPrice(analytics.revenue?.total)}
            </span>
            <span className="trend-summary-box-sub">
              {analytics.revenue?.totalTransactions ?? 0} completed PayOS payments
            </span>
          </div>
        </div>
      </div>

      <div className="table-container" style={{ marginTop: 20 }}>
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <span className="table-title">Recent Users</span>
            <span className="table-count">{recentUsers.length}</span>
          </div>
          <div className="table-toolbar-right">
            <Link to="/admin/users" className="btn btn-ghost btn-sm">View all</Link>
          </div>
        </div>
        <div className="table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined Date</th>
              </tr>
            </thead>
            <tbody>
              {loading && recentUsers.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    <ArrowClockwise size={20} className="spin" style={{ marginBottom: 6 }} />
                    <div>Loading user list...</div>
                  </td>
                </tr>
              ) : recentUsers.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    No users yet.
                  </td>
                </tr>
              ) : (
                recentUsers.map(u => {
                  const name = u.display_name || u.displayName || u.username || 'Player'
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
                        {joined ? new Date(joined).toLocaleDateString('en-US') : '—'}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="table-container" style={{ marginTop: 20 }}>
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <span className="table-title">Recent Top-Up Transactions</span>
            <span className="table-count">{recentPayments.length}</span>
          </div>
          <div className="table-toolbar-right">
            <Link to="/admin/transactions" className="btn btn-ghost btn-sm">View all</Link>
          </div>
        </div>
        <div className="table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Gateway Txn ID</th>
                <th>User</th>
                <th>Amount</th>
                <th>Gems Credited</th>
                <th>Status</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {loading && recentPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    <ArrowClockwise size={20} className="spin" style={{ marginBottom: 6 }} />
                    <div>Loading transactions...</div>
                  </td>
                </tr>
              ) : recentPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    No transactions recorded yet.
                  </td>
                </tr>
              ) : (
                recentPayments.map(t => {
                  const txnId = t.gateway_transaction_id || t.id?.slice(0, 12) || 'TXN-—'
                  const userName = t.users?.display_name || t.users?.username || '—'
                  const username = t.users?.username ? `@${t.users.username}` : ''
                  const amount = fmtPrice(t.amount, t.fiat_currency)
                  const gems = t.gem_amount || 0
                  const time = t.created_at ? new Date(t.created_at).toLocaleString('en-US') : '—'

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
