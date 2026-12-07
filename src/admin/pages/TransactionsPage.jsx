import { useState, useEffect, useCallback } from 'react'
import { getFriendlyErrorMessage } from '@/utils/helpers'
import {
  MagnifyingGlass, Eye, CaretUp, CaretDown,
  ArrowClockwise, WarningCircle, X
} from '@phosphor-icons/react'
import { paymentService } from '@/services'
import './TransactionsPage.css'

const PAGE_SIZE = 10

const SKIN_DISPLAY_NAMES = {
  reiny_default: 'Reiny (Default)',
  reiny_forest: 'Forest Reiny',
  reiny_ice: 'Ice Reiny',
  reiny_santa: 'Santa Reiny',
}

function formatItemName(rawName) {
  if (!rawName) return 'Unknown Item'
  const key = rawName.toLowerCase()
  if (SKIN_DISPLAY_NAMES[key]) return SKIN_DISPLAY_NAMES[key]
  return rawName
    .split('_')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ')
}

function StatusBadge({ status }) {
  const s = status?.toLowerCase()
  const cfg = {
    completed: { cls: 'badge-success', dot: 'var(--success)', label: 'Success' },
    paid:      { cls: 'badge-success', dot: 'var(--success)', label: 'Success' },
    success:   { cls: 'badge-success', dot: 'var(--success)', label: 'Success' },
    pending:   { cls: 'badge-warning', dot: 'var(--warning)', label: 'Pending' },
    failed:    { cls: 'badge-error',   dot: 'var(--error)',   label: 'Failed' },
    cancelled: { cls: 'badge-muted',   dot: 'var(--text-dim)', label: 'Cancelled' },
    canceled:  { cls: 'badge-muted',   dot: 'var(--text-dim)', label: 'Cancelled' },
  }[s] || { cls: 'badge-muted', dot: 'var(--text-dim)', label: status === 'cancelled' || status === 'canceled' ? 'Cancelled' : (status || 'Other') }

  return (
    <span className={`badge ${cfg.cls}`}>
      <span className="badge-dot" style={{ background: cfg.dot }} />
      {cfg.label}
    </span>
  )
}

export default function TransactionsPage() {
  const [activeTab, setActiveTab] = useState('payments') // 'payments' | 'purchases'

  // ── Tab 1: Gem Top-Up Payments state ──
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [payments, setPayments] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const [errorMsg, setErrorMsg] = useState(null)

  // ── Tab 2: Shop Purchases state ──
  const [pSearch, setPSearch] = useState('')
  const [debouncedPSearch, setDebouncedPSearch] = useState('')
  const [currencyFilter, setCurrencyFilter] = useState('all') // 'all' | 'coins' | 'gems'
  const [filterUser, setFilterUser] = useState(null) // { id, username, display_name } | null
  const [sortBy, setSortBy] = useState('purchased_at') // 'purchased_at' | 'user' | 'total_price'
  const [sortOrder, setSortOrder] = useState('desc') // 'asc' | 'desc'
  const [pPage, setPPage] = useState(1)
  const [purchases, setPurchases] = useState([])
  const [pTotal, setPTotal] = useState(0)
  const [pTotalPages, setPTotalPages] = useState(1)
  const [pLoading, setPLoading] = useState(false)
  const [selectedPurchase, setSelectedPurchase] = useState(null)
  const [pErrorMsg, setPErrorMsg] = useState(null)

  // Debounce search (Payments)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  // Debounce search (Purchases)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPSearch(pSearch)
      setPPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [pSearch])

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await paymentService.getPayments({
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      })

      if (res && res.data) {
        setPayments(res.data)
        setTotal(res.total || res.data.length)
        setTotalPages(res.totalPages || Math.ceil((res.total || res.data.length) / PAGE_SIZE))
      } else {
        throw new Error('Invalid format')
      }
    } catch (err) {
      console.error('Error loading transactions:', err.message)
      setPayments([])
      setTotal(0)
      setTotalPages(1)
      setErrorMsg(getFriendlyErrorMessage(err, 'Unable to load transactions. Please try again.'))
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch, statusFilter])

  const fetchPurchases = useCallback(async () => {
    setPLoading(true)
    setPErrorMsg(null)
    try {
      const res = await paymentService.getAdminShopPurchases({
        page: pPage,
        limit: PAGE_SIZE,
        search: debouncedPSearch,
        currency: currencyFilter !== 'all' ? currencyFilter : undefined,
        userId: filterUser?.id || undefined,
        sortBy,
        sortOrder,
      })

      if (res && res.data) {
        setPurchases(res.data)
        setPTotal(res.total ?? res.data.length)
        setPTotalPages(Math.max(1, res.totalPages || Math.ceil((res.total ?? res.data.length) / PAGE_SIZE)))
      } else {
        throw new Error('Invalid format')
      }
    } catch (err) {
      console.error('Error loading shop purchases:', err.message)
      setPurchases([])
      setPTotal(0)
      setPTotalPages(1)
      setPErrorMsg(getFriendlyErrorMessage(err, 'Unable to load shop purchases. Please try again.'))
    } finally {
      setPLoading(false)
    }
  }, [pPage, debouncedPSearch, currencyFilter, filterUser, sortBy, sortOrder])

  useEffect(() => {
    fetchPayments()
  }, [fetchPayments])

  useEffect(() => {
    fetchPurchases()
  }, [fetchPurchases])

  const handleSortPurchase = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(field)
      setSortOrder(field === 'user' ? 'asc' : 'desc')
    }
    setPPage(1)
  }

  const handleFilterByUser = (user) => {
    if (!user?.id) return
    setFilterUser(user)
    setPPage(1)
  }

  const renderSortIcon = (field) => {
    if (sortBy !== field) {
      return <CaretDown size={13} style={{ opacity: 0.3 }} />
    }
    return sortOrder === 'asc'
      ? <CaretUp size={13} weight="bold" />
      : <CaretDown size={13} weight="bold" />
  }

  const fmtPrice = (v) => `₫${Number(v || 0).toLocaleString('vi-VN')}`

  const handleRefresh = () => {
    if (activeTab === 'payments') fetchPayments()
    else fetchPurchases()
  }

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Transaction History</h1>
          <p className="page-subtitle">
            Track Gem top-up payments and in-game Shop cosmetic purchases across all players.
          </p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-secondary"
            onClick={handleRefresh}
            disabled={activeTab === 'payments' ? loading : pLoading}
            title="Refresh"
          >
            <ArrowClockwise
              size={16}
              className={(activeTab === 'payments' ? loading : pLoading) ? 'spin' : ''}
            /> Refresh
          </button>
        </div>
      </div>

      {/* Main Switcher Tabs */}
      <div className="admin-txn-switcher" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'payments'}
          className={`admin-txn-switch-btn ${activeTab === 'payments' ? 'active' : ''}`}
          onClick={() => setActiveTab('payments')}
        >
          <span>💳</span>
          <span>Gem Top-Up Transactions</span>
          <span className="admin-txn-switch-count">{total}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'purchases'}
          className={`admin-txn-switch-btn ${activeTab === 'purchases' ? 'active' : ''}`}
          onClick={() => setActiveTab('purchases')}
        >
          <span>🛍️</span>
          <span>Shop Purchase History</span>
          <span className="admin-txn-switch-count">{pTotal}</span>
        </button>
      </div>

      {activeTab === 'payments' ? (
        <>
          {errorMsg && !loading && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              <WarningCircle size={18} weight="fill" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="table-container">
            <div className="table-toolbar">
              <div className="table-toolbar-left">
                <span className="table-title">Top-Up Transactions</span>
                <span className="table-count">{total}</span>
                <div className="search-box">
                  <MagnifyingGlass className="search-box-icon" size={14} />
                  <input
                    type="search"
                    placeholder="Txn ID, user..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search transactions"
                  />
                </div>
              </div>
              <div className="table-toolbar-right">
                <div className="tabs">
                  {[
                    ['all', 'All'],
                    ['completed', 'Success'],
                    ['pending', 'Pending'],
                    ['failed', 'Failed'],
                    ['cancelled', 'Cancelled'],
                  ].map(([v, l]) => (
                    <button
                      key={v}
                      className={`tab-btn ${statusFilter === v ? 'active' : ''}`}
                      onClick={() => {
                        setStatusFilter(v)
                        setPage(1)
                      }}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="table-scroll table-fixed" style={{ minHeight: 565 }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Gateway Txn ID</th>
                    <th>User</th>
                    <th>Amount</th>
                    <th>Gems Credited</th>
                    <th>Status</th>
                    <th>Timestamp</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', height: 520, color: 'var(--text-muted)' }}>
                        <ArrowClockwise size={20} className="spin" style={{ marginRight: 8, verticalAlign: 'middle' }} />
                        Loading transactions...
                      </td>
                    </tr>
                  ) : payments.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', height: 520, color: 'var(--text-dim)' }}>
                        No transactions found
                      </td>
                    </tr>
                  ) : (
                    <>
                      {payments.map((t) => (
                        <tr key={t.id}>
                          <td className="txn-id">{t.gateway_transaction_id || t.id.slice(0, 10)}</td>
                          <td className="txn-user-name">
                            <div style={{ fontWeight: 600 }}>{t.users?.display_name || t.users?.username || '—'}</div>
                            <div style={{ fontSize: 11.5, color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>
                              @{t.users?.username || 'user'}
                            </div>
                          </td>
                          <td className="txn-amount-credit">+{fmtPrice(t.amount)}</td>
                          <td>
                            <span className="badge badge-purple" style={{ fontFamily: 'var(--mono)', fontWeight: 700 }}>
                              💎 +{t.gem_amount || 0} Gems
                            </span>
                          </td>
                          <td>
                            <StatusBadge status={t.status} />
                          </td>
                          <td style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
                            {t.created_at ? new Date(t.created_at).toLocaleString('en-US') : '—'}
                          </td>
                          <td>
                            <button
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => setSelected(t)}
                              aria-label={`View details of ${t.id}`}
                            >
                              <Eye size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {Array.from({ length: Math.max(0, PAGE_SIZE - payments.length) }).map((_, i) => (
                        <tr key={`filler-${i}`} className="filler-row" aria-hidden="true" style={{ height: 53 }}>
                          <td colSpan={7} style={{ borderBottom: '1px solid var(--divider)', pointerEvents: 'none', userSelect: 'none' }}>
                            &nbsp;
                          </td>
                        </tr>
                      ))}
                    </>
                  )}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span className="pagination-info">
                Page {page} of {totalPages} ({total} transactions)
              </span>
              <div className="pagination-controls">
                <button className="page-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous">
                  ‹
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>
                    {p}
                  </button>
                ))}
                <button
                  className="page-btn"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  aria-label="Next"
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          {pErrorMsg && !pLoading && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              <WarningCircle size={18} weight="fill" />
              <span>{pErrorMsg}</span>
            </div>
          )}

          <div className="table-container">
            <div className="table-toolbar">
              <div className="table-toolbar-left">
                <span className="table-title">Shop Purchases</span>
                <span className="table-count">{pTotal}</span>
                <div className="search-box">
                  <MagnifyingGlass className="search-box-icon" size={14} />
                  <input
                    type="search"
                    placeholder="User, item name, order ID..."
                    value={pSearch}
                    onChange={(e) => setPSearch(e.target.value)}
                    aria-label="Search shop purchases"
                  />
                </div>
                {filterUser && (
                  <span className="txn-user-filter-chip">
                    <span>User: @{filterUser.username}</span>
                    <button
                      type="button"
                      className="txn-chip-clear"
                      onClick={() => {
                        setFilterUser(null)
                        setPPage(1)
                      }}
                      title="Clear user filter"
                      aria-label="Clear user filter"
                    >
                      <X size={12} />
                    </button>
                  </span>
                )}
              </div>

              <div className="table-toolbar-right">
                <div className="tabs">
                  {[
                    ['all', 'All'],
                    ['coins', '🪙 Coins'],
                    ['gems', '💎 Gems'],
                  ].map(([v, l]) => (
                    <button
                      key={v}
                      className={`tab-btn ${currencyFilter === v ? 'active' : ''}`}
                      onClick={() => {
                        setCurrencyFilter(v)
                        setPPage(1)
                      }}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="table-scroll table-fixed" style={{ minHeight: 565 }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th
                      className="sortable-th"
                      onClick={() => handleSortPurchase('user')}
                      title="Click to sort by User (A-Z / Z-A)"
                    >
                      <div className="sortable-th-content">
                        <span>User</span>
                        {renderSortIcon('user')}
                      </div>
                    </th>
                    <th>Item(s)</th>
                    <th
                      className="sortable-th"
                      onClick={() => handleSortPurchase('total_price')}
                      title="Click to sort by Total Price"
                    >
                      <div className="sortable-th-content">
                        <span>Total Price</span>
                        {renderSortIcon('total_price')}
                      </div>
                    </th>
                    <th>Currency</th>
                    <th
                      className="sortable-th"
                      onClick={() => handleSortPurchase('purchased_at')}
                      title="Click to sort by Purchase Time"
                    >
                      <div className="sortable-th-content">
                        <span>Purchased At</span>
                        {renderSortIcon('purchased_at')}
                      </div>
                    </th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {pLoading ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', height: 520, color: 'var(--text-muted)' }}>
                        <ArrowClockwise size={20} className="spin" style={{ marginRight: 8, verticalAlign: 'middle' }} />
                        Loading shop purchases...
                      </td>
                    </tr>
                  ) : purchases.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', height: 520, color: 'var(--text-dim)' }}>
                        No shop purchases found
                      </td>
                    </tr>
                  ) : (
                    <>
                      {purchases.map((p) => {
                        const isGems = (p.currency_used || '').toLowerCase() === 'gems'
                        const lineItems = p.purchase_items || []

                        return (
                          <tr key={p.id}>
                            <td className="txn-id">#{p.id?.slice(0, 8).toUpperCase()}</td>
                            <td className="txn-user-name">
                              <button
                                type="button"
                                className="txn-user-filter-btn"
                                onClick={() => handleFilterByUser(p.users)}
                                title="Click to filter purchases by this user"
                              >
                                <div style={{ fontWeight: 600 }}>
                                  {p.users?.display_name || p.users?.username || '—'}
                                </div>
                                <div style={{ fontSize: 11.5, color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>
                                  @{p.users?.username || 'user'}
                                </div>
                              </button>
                            </td>
                            <td className="txn-item-name">
                              {lineItems.length > 0 ? (
                                lineItems.map((pi) => (
                                  <div key={pi.id} className="txn-purchase-item-row">
                                    <span style={{ color: 'var(--text)', fontWeight: 600 }}>
                                      {formatItemName(pi.items?.name)}
                                    </span>
                                    <span className="txn-item-code">
                                      ({pi.items?.name || 'item'})
                                    </span>
                                  </div>
                                ))
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className={isGems ? 'txn-price-gems' : 'txn-price-coins'}>
                              {isGems ? '💎 ' : '🪙 '}
                              {Number(p.total_price || 0).toLocaleString()} {isGems ? 'Gems' : 'Coins'}
                            </td>
                            <td>
                              <span className={`badge ${isGems ? 'badge-purple' : 'badge-warning'}`}>
                                {isGems ? 'Gems' : 'Coins'}
                              </span>
                            </td>
                            <td style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
                              {p.purchased_at ? new Date(p.purchased_at).toLocaleString('en-US') : '—'}
                            </td>
                            <td>
                              <button
                                className="btn btn-ghost btn-icon btn-sm"
                                onClick={() => setSelectedPurchase(p)}
                                aria-label={`View purchase ${p.id}`}
                              >
                                <Eye size={15} />
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                      {Array.from({ length: Math.max(0, PAGE_SIZE - purchases.length) }).map((_, i) => (
                        <tr key={`p-filler-${i}`} className="filler-row" aria-hidden="true" style={{ height: 53 }}>
                          <td colSpan={7} style={{ borderBottom: '1px solid var(--divider)', pointerEvents: 'none', userSelect: 'none' }}>
                            &nbsp;
                          </td>
                        </tr>
                      ))}
                    </>
                  )}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span className="pagination-info">
                Page {pPage} of {pTotalPages} ({pTotal} purchases)
              </span>
              <div className="pagination-controls">
                <button className="page-btn" disabled={pPage <= 1} onClick={() => setPPage((pg) => pg - 1)} aria-label="Previous">
                  ‹
                </button>
                {Array.from({ length: pTotalPages }, (_, i) => i + 1).map((pg) => (
                  <button key={pg} className={`page-btn ${pg === pPage ? 'active' : ''}`} onClick={() => setPPage(pg)}>
                    {pg}
                  </button>
                ))}
                <button
                  className="page-btn"
                  disabled={pPage >= pTotalPages}
                  onClick={() => setPPage((pg) => pg + 1)}
                  aria-label="Next"
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Modal: Top-Up Payment Details */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal txn-modal-dialog" onClick={(e) => e.stopPropagation()} role="dialog">
            <div className="modal-header">
              <h2 className="modal-title">Transaction Details</h2>
              <button className="modal-close" onClick={() => setSelected(null)} aria-label="Close">
                ✕
              </button>
            </div>
            <div className="modal-body">
              {[
                ['System ID', selected.id],
                ['Gateway Txn ID', selected.gateway_transaction_id || '—'],
                ['Payer', `${selected.users?.display_name || ''} (@${selected.users?.username || ''})`],
                ['Payment Amount', fmtPrice(selected.amount)],
                ['Gems Credited', `💎 ${selected.gem_amount || 0} Gems`],
                ['Status', selected.status === 'completed' || selected.status === 'success' || selected.status === 'PAID' ? '✅ Success' : selected.status === 'pending' ? '⏳ Pending' : selected.status === 'cancelled' || selected.status === 'canceled' ? '⚪ Cancelled' : '❌ Failed'],
                ['Created At', selected.created_at ? new Date(selected.created_at).toLocaleString('en-US') : '—'],
              ].map(([k, v]) => (
                <div key={k} className="txn-detail-row">
                  <span className="txn-detail-key">{k}</span>
                  <span className={`txn-detail-val ${k.includes('ID') ? 'mono' : ''}`}>{v}</span>
                </div>
              ))}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Shop Purchase Details */}
      {selectedPurchase && (
        <div className="modal-overlay" onClick={() => setSelectedPurchase(null)}>
          <div className="modal txn-modal-dialog" onClick={(e) => e.stopPropagation()} role="dialog">
            <div className="modal-header">
              <h2 className="modal-title">Shop Purchase Details</h2>
              <button className="modal-close" onClick={() => setSelectedPurchase(null)} aria-label="Close">
                ✕
              </button>
            </div>
            <div className="modal-body">
              {[
                ['Order ID', selectedPurchase.id],
                ['Buyer', `${selectedPurchase.users?.display_name || selectedPurchase.users?.username || '—'} (@${selectedPurchase.users?.username || 'user'})`],
                ['Email', selectedPurchase.users?.email || '—'],
                ['Currency', (selectedPurchase.currency_used || 'coins').toUpperCase()],
                [
                  'Total Price',
                  `${(selectedPurchase.currency_used || '').toLowerCase() === 'gems' ? '💎' : '🪙'} ${Number(selectedPurchase.total_price || 0).toLocaleString()} ${(selectedPurchase.currency_used || '').toLowerCase() === 'gems' ? 'Gems' : 'Coins'}`,
                ],
                ['Purchased At', selectedPurchase.purchased_at ? new Date(selectedPurchase.purchased_at).toLocaleString('en-US') : '—'],
              ].map(([k, v]) => (
                <div key={k} className="txn-detail-row">
                  <span className="txn-detail-key">{k}</span>
                  <span className={`txn-detail-val ${k.includes('ID') ? 'mono' : ''}`}>{v}</span>
                </div>
              ))}

              <div className="txn-purchase-items-box">
                <div className="txn-detail-key" style={{ marginBottom: 8 }}>Purchased Items</div>
                {(selectedPurchase.purchase_items || []).map((pi) => (
                  <div key={pi.id} className="txn-purchase-modal-item">
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--text)' }}>
                        {formatItemName(pi.items?.name)}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>
                        {pi.items?.name || '—'}
                        {pi.items?.categories?.name ? ` • ${pi.items.categories.name}` : ''}
                      </div>
                    </div>
                    <div style={{ fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 12.5 }}>
                      {Number(pi.price_paid || 0).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setSelectedPurchase(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
