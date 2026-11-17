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
    completed: { cls: 'badge-success', dot: 'var(--success)', label: 'Thành công' },
    paid:      { cls: 'badge-success', dot: 'var(--success)', label: 'Thành công' },
    success:   { cls: 'badge-success', dot: 'var(--success)', label: 'Thành công' },
    pending:   { cls: 'badge-warning', dot: 'var(--warning)', label: 'Chờ xử lý' },
    failed:    { cls: 'badge-error',   dot: 'var(--error)',   label: 'Thất bại' },
    cancelled: { cls: 'badge-muted',   dot: 'var(--text-dim)', label: 'Đã hủy' },
    canceled:  { cls: 'badge-muted',   dot: 'var(--text-dim)', label: 'Đã hủy' },
  }[s] || { cls: 'badge-muted', dot: 'var(--text-dim)', label: status === 'cancelled' || status === 'canceled' ? 'Đã hủy' : (status || 'Khác') }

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
      console.error('Lỗi khi tải giao dịch:', err.message)
      setPayments([])
      setTotal(0)
      setTotalPages(1)
      setErrorMsg(err.response?.data?.message || err.message || 'Không thể kết nối tới máy chủ.')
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
          <h1 className="page-title">Lịch sử giao dịch</h1>
          <p className="page-subtitle">Theo dõi các giao dịch nạp tiền, mua Gems qua cổng thanh toán.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={fetchPayments} disabled={loading} title="Làm mới">
            <ArrowClockwise size={16} className={loading ? 'spin' : ''} /> Làm mới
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
            <span className="table-title">Giao dịch nạp tiền</span>
            <span className="table-count">{total}</span>
            <div className="search-box">
              <MagnifyingGlass className="search-box-icon" size={14} />
              <input
                type="search"
                placeholder="Mã GD, người dùng..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Tìm giao dịch"
              />
            </div>
          </div>
          <div className="table-toolbar-right">
            <div className="tabs">
              {[
                ['all', 'Tất cả'],
                ['completed', 'Thành công'],
                ['pending', 'Chờ xử lý'],
                ['failed', 'Thất bại'],
                ['cancelled', 'Đã hủy'],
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
                <th>Mã GD Cổng</th>
                <th>Người nạp</th>
                <th>Số tiền</th>
                <th>Quy đổi Gems</th>
                <th>Trạng thái</th>
                <th>Thời gian</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', height: 520, color: 'var(--text-muted)' }}>
                    <ArrowClockwise size={20} className="spin" style={{ marginRight: 8, verticalAlign: 'middle' }} />
                    Đang tải danh sách giao dịch...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', height: 520, color: 'var(--text-dim)' }}>
                    Không tìm thấy giao dịch nào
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
                        {t.created_at ? new Date(t.created_at).toLocaleString('vi-VN') : '—'}
                      </td>
                      <td>
                        <button
                          className="btn btn-ghost btn-icon btn-sm"
                          onClick={() => setSelected(t)}
                          aria-label={`Xem chi tiết ${t.id}`}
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
            Trang {page} / {totalPages} ({total} giao dịch)
          </span>
          <div className="pagination-controls">
            <button className="page-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Trước">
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
              aria-label="Sau"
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
              <h2 className="modal-title">Chi tiết giao dịch</h2>
              <button className="modal-close" onClick={() => setSelected(null)} aria-label="Đóng">
                ✕
              </button>
            </div>
            <div className="modal-body">
              {[
                ['Mã hệ thống', selected.id],
                ['Mã giao dịch Cổng', selected.gateway_transaction_id || '—'],
                ['Người nạp tiền', `${selected.users?.display_name || ''} (@${selected.users?.username || ''})`],
                ['Số tiền thanh toán', fmtPrice(selected.amount, selected.fiat_currency)],
                ['Gems nhận được', `💎 ${selected.gem_amount || 0} Gems`],
                ['Trạng thái', selected.status === 'completed' || selected.status === 'success' || selected.status === 'PAID' ? '✅ Thành công' : selected.status === 'pending' ? '⏳ Chờ xử lý' : selected.status === 'cancelled' || selected.status === 'canceled' ? '⚪ Đã hủy' : '❌ Thất bại'],
                ['Thời gian tạo', selected.created_at ? new Date(selected.created_at).toLocaleString('vi-VN') : '—'],
              ].map(([k, v]) => (
                <div key={k} className="txn-detail-row">
                  <span className="txn-detail-key">{k}</span>
                  <span className={`txn-detail-val ${k.includes('Mã') ? 'mono' : ''}`}>{v}</span>
                </div>
              ))}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setSelected(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
