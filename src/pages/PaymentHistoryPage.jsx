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
    if (!window.confirm(`Bạn có chắc chắn muốn hủy đơn hàng #${orderCode} không?`)) {
      return
    }

    try {
      setCancellingCode(orderCode)
      setError('')
      const res = await paymentService.cancelPayment(orderCode)
      setCancelSuccessMsg(res?.message || 'Hủy đơn nạp tiền thành công!')
      // Cập nhật trạng thái trực tiếp trong danh sách giao dịch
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
        'Không thể hủy đơn nạp. Vui lòng thử lại.'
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
        'Không thể tải lịch sử giao dịch. Vui lòng thử lại.'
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
            <span>LỊCH SỬ NẠP GEMS</span>
          </div>
          <div className="history-header-row">
            <div>
              <h1 className="history-title">Lịch Sử Giao Dịch Của Tôi</h1>
              <p className="history-subtitle">
                Xem lại danh sách tất cả các đơn nạp tiền, mã VietQR và trạng thái cộng Gems vào tài khoản.
              </p>
            </div>
            <Link to="/topup" className="btn-topup-more">
              <span>💎</span>
              <span>Nạp Thêm Gems</span>
            </Link>
          </div>
        </div>

        {/* Not Authenticated Warning */}
        {!isAuthenticated ? (
          <div className="history-guest-card">
            <div className="guest-icon">🔒</div>
            <h3 className="guest-title">Vui Lòng Đăng Nhập</h3>
            <p className="guest-desc">
              Bạn cần đăng nhập tài khoản TrollArena để xem lịch sử nạp tiền và trạng thái giao dịch.
            </p>
            <Link
              to="/login"
              state={{ from: '/payment/history' }}
              className="btn-guest-login"
            >
              🔑 Đăng Nhập Ngay
            </Link>
          </div>
        ) : (
          <>
            {/* Stats Overview */}
            <div className="history-stats-grid">
              <div className="stat-box">
                <div className="stat-box-icon">📦</div>
                <div className="stat-box-info">
                  <div className="stat-box-label">Tổng Số Đơn</div>
                  <div className="stat-box-val">{total} giao dịch</div>
                </div>
              </div>

              <div className="stat-box">
                <div className="stat-box-icon">💵</div>
                <div className="stat-box-info">
                  <div className="stat-box-label">Tổng Tiền Đã Nạp</div>
                  <div className="stat-box-val val-green">{formatVND(totalCompletedAmount)}</div>
                </div>
              </div>

              <div className="stat-box">
                <div className="stat-box-icon">💎</div>
                <div className="stat-box-info">
                  <div className="stat-box-label">Gems Đã Nhận</div>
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
                  Tất Cả ({history.length})
                </button>
                <button
                  className={`filter-btn ${statusFilter === 'completed' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('completed')}
                >
                  ✓ Thành Công ({history.filter((i) => i.status?.toLowerCase() === 'completed').length})
                </button>
                <button
                  className={`filter-btn ${statusFilter === 'cancelled' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('cancelled')}
                >
                  ✕ Đã Hủy ({history.filter((i) => i.status?.toLowerCase() === 'cancelled').length})
                </button>
                <button
                  className={`filter-btn ${statusFilter === 'pending' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('pending')}
                >
                  ⏳ Đang Chờ ({history.filter((i) => i.status?.toLowerCase() === 'pending').length})
                </button>
              </div>

              <button
                className="btn-refresh"
                onClick={() => loadHistory(page)}
                disabled={loading}
                title="Làm mới dữ liệu"
              >
                🔄 Làm mới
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
                  <span>Đang tải lịch sử giao dịch...</span>
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="history-empty">
                  <div className="empty-icon">📭</div>
                  <h3 className="empty-title">Không Tìm Thấy Giao Dịch</h3>
                  <p className="empty-desc">
                    {statusFilter === 'all'
                      ? 'Bạn chưa có giao dịch nạp tiền nào. Hãy nạp Gems ngay để trang bị skin độc quyền!'
                      : `Không có giao dịch nào ở trạng thái "${statusFilter}".`}
                  </p>
                  <Link to="/topup" className="btn-empty-topup">
                    💎 Nạp Gems Ngay
                  </Link>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="history-table">
                    <thead>
                      <tr>
                        <th>MÃ ĐƠN HÀNG</th>
                        <th>GÓI NHẬN</th>
                        <th>SỐ TIỀN</th>
                        <th>TRẠNG THÁI</th>
                        <th>THỜI GIAN</th>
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
                                  title="Sao chép mã đơn"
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
                                  <span className="dot" /> Thành công
                                </span>
                              )}
                              {isCancelled && (
                                <span className="status-badge status-cancelled">
                                  <span className="dot" /> Đã hủy
                                </span>
                              )}
                              {isPending && (
                                <div className="status-pending-cell">
                                  <span className="status-badge status-pending">
                                    <span className="dot" /> Đang chờ
                                  </span>
                                  <button
                                    className="btn-cancel-pending"
                                    onClick={() => handleCancelOrder(item.orderCode || item.transactionId)}
                                    disabled={isCancellingThis}
                                    title="Hủy đơn giao dịch này"
                                  >
                                    {isCancellingThis ? 'Đang hủy...' : '✕ Hủy đơn'}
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
                    ← Trang trước
                  </button>
                  <span className="page-indicator">
                    Trang <strong>{page}</strong> / {totalPages}
                  </span>
                  <button
                    className="page-btn"
                    onClick={() => loadHistory(page + 1)}
                    disabled={page >= totalPages || loading}
                  >
                    Trang sau →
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
