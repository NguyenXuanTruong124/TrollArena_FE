import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '@/components/Navbar'
import paymentService from '@/services/paymentService'
import authService from '@/services/authService'
import './PaymentHistoryPage.css'

const SKIN_DISPLAY_NAMES = {
  reiny_default: 'Reiny (Default)',
  reiny_forest: 'Forest Reiny',
  reiny_ice: 'Ice Reiny',
  reiny_santa: 'Santa Reiny',
}

function formatItemDisplayName(rawName) {
  if (!rawName) return 'Unknown Item'
  const key = rawName.toLowerCase()
  if (SKIN_DISPLAY_NAMES[key]) return SKIN_DISPLAY_NAMES[key]
  return rawName
    .split('_')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ')
}

export default function PaymentHistoryPage() {
  const [activeTab, setActiveTab] = useState('topup') // 'topup' | 'shop'

  // ── Top-Up History state ──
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

  // ── Shop Purchases state ──
  const [purchases, setPurchases] = useState([])
  const [purchaseTotal, setPurchaseTotal] = useState(0)
  const [purchasePage, setPurchasePage] = useState(1)
  const [purchaseTotalPages, setPurchaseTotalPages] = useState(1)
  const [currencyFilter, setCurrencyFilter] = useState('all') // 'all' | 'coins' | 'gems'
  const [purchaseLoading, setPurchaseLoading] = useState(false)
  const [purchaseError, setPurchaseError] = useState('')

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

  const loadShopPurchases = useCallback(async (currentPage = 1) => {
    if (!authService.isAuthenticated()) {
      setPurchaseLoading(false)
      return
    }

    try {
      setPurchaseLoading(true)
      setPurchaseError('')
      const res = await paymentService.getMyShopPurchases({ page: currentPage, limit })
      if (res) {
        const list = res.data || (Array.isArray(res) ? res : [])
        setPurchases(list)
        setPurchaseTotal(res.total ?? list.length)
        setPurchaseTotalPages(res.totalPages || Math.ceil((res.total ?? list.length) / limit) || 1)
        setPurchasePage(res.page || currentPage)
      }
    } catch (err) {
      console.error('Failed to load shop purchases:', err)
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to load shop purchase history. Please try again.'
      setPurchaseError(msg)
    } finally {
      setPurchaseLoading(false)
    }
  }, [limit])

  useEffect(() => {
    loadHistory(1)
    loadShopPurchases(1)
  }, [loadHistory, loadShopPurchases])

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

  // Filter top-up history
  const filteredHistory = history.filter((item) => {
    if (statusFilter === 'all') return true
    return item.status?.toLowerCase() === statusFilter.toLowerCase()
  })

  // Top-up summary stats
  const completedItems = history.filter((i) => i.status?.toLowerCase() === 'completed')
  const totalCompletedAmount = completedItems.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0)
  const totalCompletedGems = completedItems.reduce((acc, curr) => acc + (parseInt(curr.gemAmount, 10) || 0), 0)

  // Filter shop purchases
  const filteredPurchases = purchases.filter((p) => {
    if (currencyFilter === 'all') return true
    return (p.currency_used || 'coins').toLowerCase() === currencyFilter
  })

  // Shop purchase summary stats (on loaded page)
  const totalCoinsSpent = purchases
    .filter((p) => (p.currency_used || 'coins').toLowerCase() === 'coins')
    .reduce((acc, curr) => acc + (Number(curr.total_price) || 0), 0)
  const totalGemsSpent = purchases
    .filter((p) => (p.currency_used || '').toLowerCase() === 'gems')
    .reduce((acc, curr) => acc + (Number(curr.total_price) || 0), 0)

  return (
    <div className="history-page">
      <Navbar />

      <div className="history-container">
        {/* Header Title */}
        <div className="history-header">
          <div className="history-pill">
            <span className="pill-icon">📜</span>
            <span>TRANSACTION &amp; PURCHASE HISTORY</span>
          </div>
          <div className="history-header-row">
            <div>
              <h1 className="history-title">My Transaction History</h1>
              <p className="history-subtitle">
                Review your Gem top-up orders, VietQR statuses, and in-game cosmetic shop purchases.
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
              You need to sign in to your TrollArena account to view your top-up and shop purchase history.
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
            {/* Main Switcher Tabs */}
            <div className="history-main-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'topup'}
                className={`history-main-tab ${activeTab === 'topup' ? 'active' : ''}`}
                onClick={() => setActiveTab('topup')}
              >
                <span>💎</span>
                <span>Gem Top-Ups</span>
                <span className="main-tab-badge">{total}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'shop'}
                className={`history-main-tab ${activeTab === 'shop' ? 'active' : ''}`}
                onClick={() => setActiveTab('shop')}
              >
                <span>🛍️</span>
                <span>Shop Purchases</span>
                <span className="main-tab-badge">{purchaseTotal}</span>
              </button>
            </div>

            {activeTab === 'topup' ? (
              <>
                {/* Top-Up Stats Overview */}
                <div className="history-stats-grid">
                  <div className="stat-box">
                    <div className="stat-box-icon">📦</div>
                    <div className="stat-box-info">
                      <div className="stat-box-label">Total Top-Up Orders</div>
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

                {/* Top-Up Table */}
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

                                <td>
                                  <div className="gem-cell">
                                    <span className="gem-icon">💎</span>
                                    <strong className="gem-val">+{item.gemAmount} Gems</strong>
                                  </div>
                                </td>

                                <td>
                                  <span className="amount-cell">{formatVND(item.amount)}</span>
                                </td>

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
            ) : (
              <>
                {/* Shop Purchases Stats Overview */}
                <div className="history-stats-grid">
                  <div className="stat-box">
                    <div className="stat-box-icon">🛍️</div>
                    <div className="stat-box-info">
                      <div className="stat-box-label">Total Purchases</div>
                      <div className="stat-box-val">{purchaseTotal} orders</div>
                    </div>
                  </div>

                  <div className="stat-box">
                    <div className="stat-box-icon">🪙</div>
                    <div className="stat-box-info">
                      <div className="stat-box-label">Coins Spent</div>
                      <div className="stat-box-val val-gold">{totalCoinsSpent.toLocaleString()} Coins</div>
                    </div>
                  </div>

                  <div className="stat-box">
                    <div className="stat-box-icon">💎</div>
                    <div className="stat-box-info">
                      <div className="stat-box-label">Gems Spent</div>
                      <div className="stat-box-val val-cyan">{totalGemsSpent.toLocaleString()} Gems</div>
                    </div>
                  </div>
                </div>

                {/* Shop Purchases Filter Bar */}
                <div className="history-filter-bar">
                  <div className="filter-buttons">
                    <button
                      className={`filter-btn ${currencyFilter === 'all' ? 'active' : ''}`}
                      onClick={() => setCurrencyFilter('all')}
                    >
                      All ({purchases.length})
                    </button>
                    <button
                      className={`filter-btn ${currencyFilter === 'coins' ? 'active' : ''}`}
                      onClick={() => setCurrencyFilter('coins')}
                    >
                      🪙 Coins ({purchases.filter((p) => (p.currency_used || 'coins').toLowerCase() === 'coins').length})
                    </button>
                    <button
                      className={`filter-btn ${currencyFilter === 'gems' ? 'active' : ''}`}
                      onClick={() => setCurrencyFilter('gems')}
                    >
                      💎 Gems ({purchases.filter((p) => (p.currency_used || '').toLowerCase() === 'gems').length})
                    </button>
                  </div>

                  <button
                    className="btn-refresh"
                    onClick={() => loadShopPurchases(purchasePage)}
                    disabled={purchaseLoading}
                    title="Refresh purchases"
                  >
                    🔄 Refresh
                  </button>
                </div>

                {purchaseError && (
                  <div className="history-error-alert" role="alert">
                    <span>⚠️</span>
                    <span>{purchaseError}</span>
                  </div>
                )}

                {/* Shop Purchases Table */}
                <div className="history-table-card">
                  {purchaseLoading ? (
                    <div className="history-loading">
                      <div className="loading-spinner" />
                      <span>Loading shop purchase history...</span>
                    </div>
                  ) : filteredPurchases.length === 0 ? (
                    <div className="history-empty">
                      <div className="empty-icon">🛍️</div>
                      <h3 className="empty-title">No Shop Purchases Found</h3>
                      <p className="empty-desc">
                        {currencyFilter === 'all'
                          ? 'You have not purchased any cosmetic items in the in-game Shop yet.'
                          : `No shop purchases found paid with ${currencyFilter}.`}
                      </p>
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="history-table">
                        <thead>
                          <tr>
                            <th>ORDER ID</th>
                            <th>ITEM PURCHASED</th>
                            <th>PRICE PAID</th>
                            <th>CURRENCY</th>
                            <th>PURCHASED AT</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredPurchases.map((purchase) => {
                            const isGems = (purchase.currency_used || '').toLowerCase() === 'gems'
                            const shortId = purchase.id ? purchase.id.slice(0, 8).toUpperCase() : '—'
                            const lineItems = purchase.purchase_items || []

                            return (
                              <tr key={purchase.id}>
                                <td>
                                  <div className="order-code-cell">
                                    <strong className="order-code-val">#{shortId}</strong>
                                    <button
                                      className={`copy-code-btn ${copiedId === purchase.id ? 'copied' : ''}`}
                                      onClick={() => copyToClipboard(purchase.id, purchase.id)}
                                      title="Copy full order ID"
                                    >
                                      {copiedId === purchase.id ? '✓' : '📋'}
                                    </button>
                                  </div>
                                </td>

                                <td>
                                  <div className="purchase-items-cell">
                                    {lineItems.length > 0 ? (
                                      lineItems.map((pi) => (
                                        <div key={pi.id} className="purchase-item-line">
                                          <strong className="purchase-item-title">
                                            {formatItemDisplayName(pi.items?.name)}
                                          </strong>
                                          {pi.items?.categories?.name && (
                                            <span className="purchase-item-cat">
                                              {pi.items.categories.name}
                                            </span>
                                          )}
                                        </div>
                                      ))
                                    ) : (
                                      <span className="purchase-item-title">Shop Item</span>
                                    )}
                                  </div>
                                </td>

                                <td>
                                  <span className={isGems ? 'gem-val' : 'amount-cell'}>
                                    {isGems ? '💎 ' : '🪙 '}
                                    -{Number(purchase.total_price || 0).toLocaleString()} {isGems ? 'Gems' : 'Coins'}
                                  </span>
                                </td>

                                <td>
                                  <span className={`currency-pill ${isGems ? 'currency-gems' : 'currency-coins'}`}>
                                    {isGems ? '💎 Gems' : '🪙 Coins'}
                                  </span>
                                </td>

                                <td>
                                  <span className="date-cell">{formatDate(purchase.purchased_at)}</span>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {purchaseTotalPages > 1 && (
                    <div className="history-pagination">
                      <button
                        className="page-btn"
                        onClick={() => loadShopPurchases(purchasePage - 1)}
                        disabled={purchasePage <= 1 || purchaseLoading}
                      >
                        ← Previous
                      </button>
                      <span className="page-indicator">
                        Page <strong>{purchasePage}</strong> of {purchaseTotalPages}
                      </span>
                      <button
                        className="page-btn"
                        onClick={() => loadShopPurchases(purchasePage + 1)}
                        disabled={purchasePage >= purchaseTotalPages || purchaseLoading}
                      >
                        Next →
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
