import { useState, useEffect, useCallback } from 'react'
import {
  MagnifyingGlass,
  Prohibit, CheckCircle, Eye,
  ArrowClockwise, WarningCircle
} from '@phosphor-icons/react'
import { userService } from '@/services'
import { useToastContext } from '@/context/ToastContext'
import './UsersPage.css'

const PAGE_SIZE = 10

/** Normalize user object — hỗ trợ cả snake_case và camelCase từ API */
function normalizeUser(u) {
  return {
    ...u,
    id: u.id ?? u.userId ?? '',
    username: u.username ?? '—',
    email: u.email ?? '',
    display_name: u.display_name ?? u.displayName ?? '',
    role: u.role ?? 'user',
    status: u.status ?? u.isActive === false ? (u.status || 'InActive') : (u.status || 'Active'),
    created_at: u.created_at ?? u.createdAt ?? null,
    coins: u.wallets?.coins ?? u.wallet?.coins ?? u.coins ?? 0,
    gems: u.wallets?.gems ?? u.wallet?.gems ?? u.gems ?? 0,
  }
}

function getAvatarGradient(id = '') {
  const str = String(id)
  const h1 = Math.abs(str.charCodeAt(0) * 37 + str.charCodeAt(1) * 13) % 360
  const h2 = (h1 + 60) % 360
  return `linear-gradient(135deg, hsl(${h1},70%,45%), hsl(${h2},70%,55%))`
}

function StatusBadge({ status }) {
  const isActive = status?.toLowerCase() === 'active'
  return isActive ? (
    <span className="badge badge-success">
      <span className="badge-dot" />
      Hoạt động
    </span>
  ) : (
    <span className="badge badge-error">
      <span className="badge-dot" style={{ background: 'var(--error)' }} />
      Vô hiệu
    </span>
  )
}

export default function UsersPage() {
  const toast = useToastContext()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [users, setUsers] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const [selectedUser, setSelectedUser] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  // Fetch users from API
  const fetchUsers = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await userService.getUsers({
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      })

      if (res && res.data) {
        setUsers(res.data.map(normalizeUser))
        setTotal(res.total || res.data.length)
        setTotalPages(res.totalPages || Math.ceil((res.total || res.data.length) / PAGE_SIZE))
      } else {
        throw new Error('Định dạng dữ liệu không hợp lệ')
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách người dùng:', err.message)
      setUsers([])
      setTotal(0)
      setTotalPages(1)
      setErrorMsg(err.response?.data?.message || err.message || 'Không thể kết nối tới máy chủ.')
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch, statusFilter])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  // Xem chi tiết người dùng
  async function handleViewDetail(user) {
    setSelectedUser(user)
    setDetailLoading(true)
    try {
      const detail = await userService.getUserDetail(user.id)
      if (detail) {
        setSelectedUser((prev) => ({ ...prev, ...normalizeUser(detail) }))
      }
    } catch (err) {
      console.warn('Không thể lấy chi tiết user từ API:', err)
    } finally {
      setDetailLoading(false)
    }
  }

  // Thay đổi trạng thái người chơi
  async function handleToggleStatus(user) {
    const newStatus = user.status?.toLowerCase() === 'active' ? 'InActive' : 'Active'
    try {
      await userService.updateUserStatus(user.id, newStatus)
      const updater = (u) => u.id === user.id ? { ...u, status: newStatus } : u
      setUsers((prev) => prev.map(updater))
      if (selectedUser?.id === user.id) {
        setSelectedUser((prev) => ({ ...prev, status: newStatus }))
      }
      toast.success(
        newStatus === 'Active'
          ? `Đã kích hoạt tài khoản @${user.username}`
          : `Đã vô hiệu hóa tài khoản @${user.username}`
      )
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Không thể cập nhật trạng thái')
    }
  }

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Quản lý người dùng</h1>
          <p className="page-subtitle">Quản lý tài khoản, ví tiền và trạng thái người chơi trong game.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={fetchUsers} disabled={loading} title="Làm mới">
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
        {/* Toolbar */}
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <span className="table-title">Danh sách người dùng</span>
            <span className="table-count">{total}</span>
            <div className="search-box">
              <MagnifyingGlass className="search-box-icon" size={14} />
              <input
                type="search"
                placeholder="Tìm username, tên hiển thị..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Tìm kiếm người dùng"
              />
            </div>
          </div>

          <div className="table-toolbar-right">
            <div className="tabs">
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'Active', label: 'Hoạt động' },
                { id: 'InActive', label: 'Vô hiệu' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  className={`tab-btn ${statusFilter === tab.id ? 'active' : ''}`}
                  onClick={() => { setStatusFilter(tab.id); setPage(1) }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="table-scroll table-fixed" style={{ minHeight: 565 }}>
          <table className="admin-table users-table">
            <thead>
              <tr>
                <th style={{ width: 140 }}>Username</th>
                <th style={{ minWidth: 150 }}>Tên hiển thị</th>
                <th style={{ minWidth: 180 }}>Email</th>
                <th style={{ width: 85 }}>Vai trò</th>
                <th style={{ width: 105 }}>Ví Coins</th>
                <th style={{ width: 105 }}>Ví Gems</th>
                <th style={{ width: 100 }}>Trạng thái</th>
                <th style={{ width: 100 }}>Ngày tạo</th>
                <th style={{ width: 80 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="table-state-cell" style={{ height: 520 }}>
                    <ArrowClockwise size={20} className="spin" style={{ marginRight: 8, verticalAlign: 'middle' }} />
                    Đang tải dữ liệu từ máy chủ...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={9} className="table-state-cell table-empty" style={{ height: 520 }}>
                    Không tìm thấy người dùng nào
                  </td>
                </tr>
              ) : (
                <>
                  {users.map((user) => (
                    <tr key={user.id} className="user-row">
                      {/* Username */}
                      <td>
                        <span className="user-username">{user.username}</span>
                      </td>

                      {/* Tên hiển thị + avatar */}
                      <td>
                        <div className="user-display-cell">
                          <div
                            className="user-avatar"
                            style={{ background: getAvatarGradient(user.id) }}
                            aria-hidden="true"
                          >
                            {(user.display_name || user.username || 'U')[0].toUpperCase()}
                          </div>
                          <span className="user-display-name">
                            {user.display_name || <span style={{ color: 'var(--text-dim)', fontStyle: 'italic' }}>Chưa đặt tên</span>}
                          </span>
                        </div>
                      </td>

                      {/* Email */}
                      <td>
                        <span className="user-email" title={user.email || ''}>
                          {user.email || <span style={{ color: 'var(--text-dim)', fontStyle: 'italic' }}>Chưa cập nhật</span>}
                        </span>
                      </td>

                      {/* Vai trò */}
                      <td>
                        <span className={`badge ${user.role === 'admin' ? 'badge-purple' : 'badge-info'}`}>
                          {user.role || 'user'}
                        </span>
                      </td>

                      {/* Coins */}
                      <td>
                        <span className="wallet-coins">
                          🪙 {Number(user.coins || 0).toLocaleString()}
                        </span>
                      </td>

                      {/* Gems */}
                      <td>
                        <span className="wallet-gems">
                          💎 {Number(user.gems || 0).toLocaleString()}
                        </span>
                      </td>

                      {/* Trạng thái */}
                      <td>
                        <StatusBadge status={user.status} />
                      </td>

                      {/* Ngày tạo */}
                      <td className="user-date">
                        {user.created_at
                          ? new Date(user.created_at).toLocaleDateString('vi-VN')
                          : '—'}
                      </td>

                      {/* Thao tác */}
                      <td>
                        <div className="row-actions">
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            title="Xem chi tiết"
                            onClick={() => handleViewDetail(user)}
                            aria-label={`Xem chi tiết ${user.username}`}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            title={user.status?.toLowerCase() === 'active' ? 'Khóa tài khoản' : 'Mở khóa'}
                            onClick={() => handleToggleStatus(user)}
                            aria-label={`Đổi trạng thái ${user.username}`}
                          >
                            {user.status?.toLowerCase() === 'active' ? (
                              <Prohibit size={15} style={{ color: 'var(--error)' }} />
                            ) : (
                              <CheckCircle size={15} style={{ color: 'var(--success)' }} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {Array.from({ length: Math.max(0, PAGE_SIZE - users.length) }).map((_, i) => (
                    <tr key={`filler-${i}`} className="filler-row" aria-hidden="true" style={{ height: 53 }}>
                      <td colSpan={9} style={{ borderBottom: '1px solid var(--divider)', pointerEvents: 'none', userSelect: 'none' }}>
                        &nbsp;
                      </td>
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="pagination">
          <span className="pagination-info">
            Trang {page} / {totalPages} ({total} kết quả)
          </span>
          <div className="pagination-controls">
            <button
              className="page-btn"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Trang trước"
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .slice(Math.max(0, page - 3), Math.min(totalPages, page + 2))
              .map((p) => (
                <button
                  key={p}
                  className={`page-btn ${p === page ? 'active' : ''}`}
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
            <button
              className="page-btn"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Trang sau"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {/* User Detail Modal */}
      {selectedUser && (
        <div className="modal-overlay" onClick={() => setSelectedUser(null)}>
          <div className="modal user-detail-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2 className="modal-title">Chi tiết người dùng</h2>
              <button className="modal-close" onClick={() => setSelectedUser(null)} aria-label="Đóng">✕</button>
            </div>

            <div className="modal-body">
              {/* Avatar + tên */}
              <div className="user-detail-hero">
                <div
                  className="user-detail-big-avatar"
                  style={{ background: getAvatarGradient(selectedUser.id) }}
                >
                  {(selectedUser.display_name || selectedUser.username || 'U')[0].toUpperCase()}
                </div>
                <div>
                  <div className="user-detail-hero-name">
                    {selectedUser.display_name || selectedUser.username}
                  </div>
                  <div className="user-detail-hero-username">@{selectedUser.username}</div>
                  {detailLoading && (
                    <div className="user-detail-loading">
                      <ArrowClockwise size={13} className="spin" /> Đang tải...
                    </div>
                  )}
                </div>
              </div>

              {/* Info rows */}
              <div className="user-detail-rows">
                <div className="detail-row">
                  <span className="detail-key">ID người dùng</span>
                  <span className="detail-value detail-mono">{selectedUser.id}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-key">Email</span>
                  <span className="detail-value">
                    {selectedUser.email || <span style={{ color: 'var(--text-dim)', fontStyle: 'italic' }}>Chưa cập nhật</span>}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-key">Vai trò</span>
                  <span className="detail-value">
                    <span className={`badge ${selectedUser.role === 'admin' ? 'badge-purple' : 'badge-info'}`}>
                      {selectedUser.role || 'user'}
                    </span>
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-key">Trạng thái</span>
                  <span className="detail-value">
                    <StatusBadge status={selectedUser.status} />
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-key">Ví Coins</span>
                  <span className="detail-value detail-coins">
                    🪙 {Number(selectedUser.coins || 0).toLocaleString()} Coins
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-key">Ví Gems</span>
                  <span className="detail-value detail-gems">
                    💎 {Number(selectedUser.gems || 0).toLocaleString()} Gems
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-key">Ngày tạo</span>
                  <span className="detail-value">
                    {selectedUser.created_at
                      ? new Date(selectedUser.created_at).toLocaleString('vi-VN')
                      : '—'}
                  </span>
                </div>
                {selectedUser.stats && (
                  <>
                    <div className="detail-row">
                      <span className="detail-key">Tổng trận tham gia</span>
                      <span className="detail-value">{selectedUser.stats.totalMatches ?? 0} trận</span>
                    </div>
                    <div className="detail-row">
                      <span className="detail-key">Vật phẩm trong kho</span>
                      <span className="detail-value">{selectedUser.stats.inventoryItemCount ?? 0} items</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="modal-footer">
              <button
                className={`btn ${selectedUser.status?.toLowerCase() === 'active' ? 'btn-danger' : 'btn-success'}`}
                onClick={() => handleToggleStatus(selectedUser)}
              >
                {selectedUser.status?.toLowerCase() === 'active' ? '🔒 Vô hiệu hóa tài khoản' : '✅ Kích hoạt tài khoản'}
              </button>
              <button className="btn btn-ghost" onClick={() => setSelectedUser(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
