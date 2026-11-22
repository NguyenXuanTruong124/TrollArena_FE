import { useState, useEffect, useCallback } from 'react'
import {
  MagnifyingGlass, Eye, ArrowUp, ArrowDown,
  ArrowClockwise, WarningCircle
} from '@phosphor-icons/react'
import { paymentService } from '@/services'
import './TransactionsPage.css'

const PAGE_SIZE = 10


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

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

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
      setErrorMsg(err.response?.data?.message || err.message || 'Cannot connect to server.')
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch, statusFilter])

  useEffect(() => {
    fetchPayments()
  }, [fetchPayments])

  const fmtPrice = (v, curr = 'VND') => `₫${Number(v || 0).toLocaleString('vi-VN')}`

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Transaction History</h1>
          <p className="page-subtitle">Track top-up transactions and Gems purchases via payment gateway.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={fetchPayments} disabled={loading} title="Refresh">
            <ArrowClockwise size={16} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>
      </div>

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
                      <td className="txn-amount-credit">+{fmtPrice(t.amount, t.fiat_currency)}</td>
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
                ['Payment Amount', fmtPrice(selected.amount, selected.fiat_currency)],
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
    </>
  )
}
