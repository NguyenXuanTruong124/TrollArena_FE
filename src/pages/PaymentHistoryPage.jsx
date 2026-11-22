import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '@/components/Navbar'
import paymentService from '@/services/paymentService'
import authService from '@/services/authService'
import './PaymentHistoryPage.css'

export default function PaymentHistoryPage() {
  const navigate = useNavigate()
  const [history, setHistory] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copiedId, setCopiedId] = useState(null)
  const [cancellingCode, setCancellingCode] = useState(null)
  const [cancelSuccessMsg, setCancelSuccessMsg] = useState('')

  const currentUser = authService.getCurrentUser()
  const isAuthenticated = authService.isAuthenticated()

  const handleCancelOrder = async (orderCode) => {
    if (!window.confirm(`Are you sure you want to cancel order #${orderCode}?`)) {
      return
    }

    try {
      setCancellingCode(orderCode)
      setError('')
      const res = await paymentService.cancelPayment(orderCode)
      setCancelSuccessMsg(res?.message || 'Top-up order cancelled successfully!')
      // Update status directly in transaction list
      setHistory((prev) =>
        prev.map((item) =>
          item.orderCode === orderCode || item.transactionId === orderCode
            ? { ...item, status: 'cancelled' }
            : item
        )
      )
      setTimeout(() => setCancelSuccessMsg(''), 4000)
    } catch (err) {
      console.error('Cancel order error:', err)
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Unable to cancel order. Please try again.'
      setError(msg)
    } finally {
      setCancellingCode(null)
    }
  }

  const loadHistory = useCallback(async (currentPage = 1) => {
    if (!authService.isAuthenticated()) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError('')
      const res = await paymentService.getPaymentHistory({ page: currentPage, limit })
      if (res) {
        const list = res.data || (Array.isArray(res) ? res : [])
        setHistory(list)
        setTotal(res.total ?? list.length)
        setTotalPages(res.totalPages || Math.ceil((res.total ?? list.length) / limit) || 1)
        setPage(res.page || currentPage)
      }
    } catch (err) {
      console.error('Failed to load payment history:', err)
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to load transaction history. Please try again.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }, [limit])

  useEffect(() => {
    loadHistory(1)
  }, [loadHistory])

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(String(text))
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const formatVND = (num) => {
    const val = typeof num === 'string' ? parseFloat(num) : num
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0)
  }

  const formatDate = (isoString) => {
    if (!isoString) return '—'
    try {
      const date = new Date(isoString)
      return date.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    } catch {
      return isoString
    }
  }

  // Filter history items by status locally or via list
  const filteredHistory = history.filter((item) => {
    if (statusFilter === 'all') return true
    return item.status?.toLowerCase() === statusFilter.toLowerCase()
  })

  // Calculate summary stats
  const completedItems = history.filter((i) => i.status?.toLowerCase() === 'completed')
  const totalCompletedAmount = completedItems.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0)
  const totalCompletedGems = completedItems.reduce((acc, curr) => acc + (parseInt(curr.gemAmount, 10) || 0), 0)

  return (
    <div className="history-page">
      <Navbar />

      <div className="history-container">
        {/* Header Title */}
        <div className="history-header">
          <div className="history-pill">
            <span className="pill-icon">📜</span>
            <span>TOP-UP HISTORY</span>
          </div>
          <div className="history-header-row">
            <div>
              <h1 className="history-title">My Transaction History</h1>
              <p className="history-subtitle">
                Review all top-up orders, VietQR codes, and Gems credit statuses for your account.
              </p>
            </div>
            <Link to="/topup" className="btn-topup-more">
              <span>💎</span>
              <span>Top-Up More Gems</span>
            </Link>
          </div>
        </div>

        {/* Not Authenticated Warning */}
        {!isAuthenticated ? (
          <div className="history-guest-card">
            <div className="guest-icon">🔒</div>
            <h3 className="guest-title">Please Sign In</h3>
            <p className="guest-desc">
              You need to sign in to your TrollArena account to view your top-up history and order status.
            </p>
            <Link
              to="/login"
              state={{ from: '/payment/history' }}
              className="btn-guest-login"
            >
              🔑 Sign In Now
            </Link>
          </div>
        ) : (
          <>
            {/* Stats Overview */}
            <div className="history-stats-grid">
              <div className="stat-box">
                <div className="stat-box-icon">📦</div>
                <div className="stat-box-info">
                  <div className="stat-box-label">Total Orders</div>
                  <div className="stat-box-val">{total} orders</div>
                </div>
              </div>

              <div className="stat-box">
                <div className="stat-box-icon">💵</div>
                <div className="stat-box-info">
                  <div className="stat-box-label">Total Amount Spent</div>
                  <div className="stat-box-val val-green">{formatVND(totalCompletedAmount)}</div>
                </div>
              </div>

              <div className="stat-box">
                <div className="stat-box-icon">💎</div>
                <div className="stat-box-info">
                  <div className="stat-box-label">Gems Received</div>
                  <div className="stat-box-val val-cyan">+{totalCompletedGems.toLocaleString()} Gems</div>
                </div>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="history-filter-bar">
              <div className="filter-buttons">
                <button
                  className={`filter-btn ${statusFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('all')}
                >
                  All ({history.length})
                </button>
                <button
                  className={`filter-btn ${statusFilter === 'completed' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('completed')}
                >
                  ✓ Success ({history.filter((i) => i.status?.toLowerCase() === 'completed').length})
                </button>
                <button
                  className={`filter-btn ${statusFilter === 'cancelled' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('cancelled')}
                >
                  ✕ Cancelled ({history.filter((i) => i.status?.toLowerCase() === 'cancelled').length})
                </button>
                <button
                  className={`filter-btn ${statusFilter === 'pending' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('pending')}
                >
                  ⏳ Pending ({history.filter((i) => i.status?.toLowerCase() === 'pending').length})
                </button>
              </div>

              <button
                className="btn-refresh"
                onClick={() => loadHistory(page)}
                disabled={loading}
                title="Refresh data"
              >
                🔄 Refresh
              </button>
            </div>

            {cancelSuccessMsg && (
              <div className="history-success-alert" role="alert">
                <span>✓</span>
                <span>{cancelSuccessMsg}</span>
              </div>
            )}

            {error && (
              <div className="history-error-alert" role="alert">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {/* Table / List View */}
            <div className="history-table-card">
              {loading ? (
                <div className="history-loading">
                  <div className="loading-spinner" />
                  <span>Loading transaction history...</span>
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="history-empty">
                  <div className="empty-icon">📭</div>
                  <h3 className="empty-title">No Transactions Found</h3>
                  <p className="empty-desc">
                    {statusFilter === 'all'
                      ? 'You have not made any top-up transactions yet. Top up now to unlock exclusive skins!'
                      : `No transactions found with status "${statusFilter}".`}
                  </p>
                  <Link to="/topup" className="btn-empty-topup">
                    💎 Top-Up Gems Now
                  </Link>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="history-table">
                    <thead>
                      <tr>
                        <th>ORDER ID</th>
                        <th>PACKAGE</th>
                        <th>AMOUNT</th>
                        <th>STATUS</th>
                        <th>TIMESTAMP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredHistory.map((item) => {
                        const isCompleted = item.status?.toLowerCase() === 'completed'
                        const isCancelled = item.status?.toLowerCase() === 'cancelled'
                        const isPending = item.status?.toLowerCase() === 'pending'
                        const isCancellingThis = cancellingCode === (item.orderCode || item.transactionId)

                        return (
                          <tr key={item.transactionId || item.orderCode}>
                            {/* Order Code */}
                            <td>
                              <div className="order-code-cell">
                                <strong className="order-code-val">#{item.orderCode}</strong>
                                <button
                                  className={`copy-code-btn ${copiedId === item.orderCode ? 'copied' : ''}`}
                                  onClick={() => copyToClipboard(item.orderCode, item.orderCode)}
                                  title="Copy order ID"
                                >
                                  {copiedId === item.orderCode ? '✓' : '📋'}
                                </button>
                              </div>
                            </td>

                            {/* Gem Amount */}
                            <td>
                              <div className="gem-cell">
                                <span className="gem-icon">💎</span>
                                <strong className="gem-val">+{item.gemAmount} Gems</strong>
                              </div>
                            </td>

                            {/* Amount VND */}
                            <td>
                              <span className="amount-cell">{formatVND(item.amount)}</span>
                            </td>

                            {/* Status */}
                            <td>
                              {isCompleted && (
                                <span className="status-badge status-completed">
                                  <span className="dot" /> Success
                                </span>
                              )}
                              {isCancelled && (
                                <span className="status-badge status-cancelled">
                                  <span className="dot" /> Cancelled
                                </span>
                              )}
                              {isPending && (
                                <div className="status-pending-cell">
                                  <span className="status-badge status-pending">
                                    <span className="dot" /> Pending
                                  </span>
                                  <button
                                    className="btn-cancel-pending"
                                    onClick={() => handleCancelOrder(item.orderCode || item.transactionId)}
                                    disabled={isCancellingThis}
                                    title="Cancel this order"
                                  >
                                    {isCancellingThis ? 'Cancelling...' : '✕ Cancel order'}
                                  </button>
                                </div>
                              )}
                              {!isCompleted && !isCancelled && !isPending && (
                                <span className="status-badge status-other">
                                  {item.status}
                                </span>
                              )}
                            </td>

                            {/* Date */}
                            <td>
                              <span className="date-cell">{formatDate(item.createdAt)}</span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="history-pagination">
                  <button
                    className="page-btn"
                    onClick={() => loadHistory(page - 1)}
                    disabled={page <= 1 || loading}
                  >
                    ← Previous
                  </button>
                  <span className="page-indicator">
                    Page <strong>{page}</strong> of {totalPages}
                  </span>
                  <button
                    className="page-btn"
                    onClick={() => loadHistory(page + 1)}
                    disabled={page >= totalPages || loading}
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
