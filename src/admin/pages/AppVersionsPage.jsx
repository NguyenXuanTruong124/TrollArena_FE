import { useState, useEffect, useCallback } from 'react'
import { Plus, PencilSimple, Trash, X, ArrowClockwise, WarningCircle, LinkSimple, CheckCircle, DeviceMobile } from '@phosphor-icons/react'
import { appVersionService } from '@/services'
import { useToastContext } from '@/context/ToastContext'
import './AppVersionsPage.css'

const PLATFORMS = [
  { value: 'all', label: 'Tất cả (All)', icon: '🌐' },
  { value: 'android', label: 'Android', icon: '🤖' },
  { value: 'ios', label: 'iOS', icon: '🍎' },
  { value: 'windows', label: 'Windows', icon: '💻' },
]

function StatusBadge({ status }) {
  const isActive = status?.toLowerCase() === 'active'
  return isActive ? (
    <span className="badge badge-success">
      <span className="badge-dot" style={{ background: 'var(--success)' }} />
      Active
    </span>
  ) : (
    <span className="badge badge-muted">
      <span className="badge-dot" style={{ background: 'var(--text-dim)' }} />
      {status || 'Deprecated'}
    </span>
  )
}

function PlatformBadge({ platform }) {
  const p = platform?.toLowerCase()
  if (p === 'android') return <span className="badge badge-success">🤖 Android</span>
  if (p === 'ios') return <span className="badge badge-info">🍎 iOS</span>
  if (p === 'windows') return <span className="badge badge-purple">💻 Windows</span>
  return <span className="badge badge-muted">🌐 {platform || 'all'}</span>
}

export default function AppVersionsPage() {
  const toast = useToastContext()
  const [versions, setVersions] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  // Filters
  const [componentFilter, setComponentFilter] = useState('all')
  const [platformFilter, setPlatformFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  // Modals
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [deleteItem, setDeleteItem] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Form state
  const [form, setForm] = useState({
    component: 'client',
    platform: 'all',
    versionCode: '',
    isMandatoryUpdate: true,
    downloadUrl: '',
    status: 'active',
    releaseNotes: '',
  })

  const fetchVersions = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await appVersionService.getAppVersions({
        page,
        limit: 20,
        component: componentFilter,
        platform: platformFilter,
        status: statusFilter,
      })

      if (res && res.data) {
        setVersions(res.data)
        setTotal(res.total ?? res.data.length)
        setTotalPages(res.totalPages || 1)
      } else if (Array.isArray(res)) {
        setVersions(res)
        setTotal(res.length)
        setTotalPages(1)
      } else {
        throw new Error('Định dạng dữ liệu không hợp lệ')
      }
    } catch (err) {
      console.error('Lỗi khi tải phiên bản ứng dụng:', err.message)
      setVersions([])
      setTotal(0)
      setErrorMsg(err.response?.data?.message || err.message || 'Không thể kết nối tới máy chủ.')
    } finally {
      setLoading(false)
    }
  }, [page, componentFilter, platformFilter, statusFilter])

  useEffect(() => {
    fetchVersions()
  }, [fetchVersions])

  function openAdd() {
    setForm({
      component: 'client',
      platform: 'all',
      versionCode: '',
      isMandatoryUpdate: true,
      downloadUrl: '',
      status: 'active',
      releaseNotes: '',
    })
    setEditItem(null)
    setShowModal(true)
  }

  function openEdit(v) {
    setForm({
      component: v.component || 'client',
      platform: v.platform || 'all',
      versionCode: v.versionCode || v.version_code || '',
      isMandatoryUpdate: v.isMandatoryUpdate !== undefined ? v.isMandatoryUpdate : v.is_mandatory_update,
      downloadUrl: v.downloadUrl || v.download_url || '',
      status: v.status || 'active',
      releaseNotes: v.releaseNotes || v.release_notes || '',
    })
    setEditItem(v)
    setShowModal(true)
  }

  async function handleSave() {
    if (!form.versionCode.trim()) {
      toast.warning('Vui lòng nhập mã phiên bản (Version Code)')
      return
    }

    setSaving(true)
    try {
      if (editItem) {
        await appVersionService.updateAppVersion(editItem.id, {
          component: form.component.trim(),
          platform: form.platform,
          versionCode: form.versionCode.trim(),
          isMandatoryUpdate: form.isMandatoryUpdate,
          downloadUrl: form.downloadUrl.trim(),
          status: form.status,
          releaseNotes: form.releaseNotes.trim(),
        })
        toast.success(`Đã cập nhật phiên bản v${form.versionCode} thành công`)
      } else {
        await appVersionService.createAppVersion({
          component: form.component.trim(),
          platform: form.platform,
          versionCode: form.versionCode.trim(),
          isMandatoryUpdate: form.isMandatoryUpdate,
          downloadUrl: form.downloadUrl.trim(),
          status: form.status,
          releaseNotes: form.releaseNotes.trim(),
        })
        toast.success(`Đã tạo phiên bản v${form.versionCode} thành công`)
      }
      setShowModal(false)
      fetchVersions()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Lỗi khi lưu phiên bản')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteItem) return
    setDeleting(true)
    try {
      const res = await appVersionService.deleteAppVersion(deleteItem.id)
      toast.success(res?.message || 'Đã xóa phiên bản thành công')
      setDeleteItem(null)
      fetchVersions()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Lỗi khi xóa phiên bản')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">App Versions</h1>
          <p className="page-subtitle">Quản lý các bản phát hành, link tải cập nhật và ghi chú phiên bản.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-ghost btn-sm" onClick={fetchVersions} disabled={loading}>
            <ArrowClockwise size={14} className={loading ? 'spin' : ''} /> Làm mới
          </button>
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Phiên bản mới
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
        <div className="table-toolbar" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="table-toolbar-left">
            <span className="table-title">Danh sách phiên bản</span>
            <span className="table-count">{total}</span>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginLeft: 'auto' }}>
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 130 }}
              value={componentFilter}
              onChange={e => { setComponentFilter(e.target.value); setPage(1) }}
            >
              <option value="all">Tất cả Component</option>
              <option value="client">Client</option>
              <option value="launcher">Launcher</option>
              <option value="server">Server</option>
            </select>

            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 130 }}
              value={platformFilter}
              onChange={e => { setPlatformFilter(e.target.value); setPage(1) }}
            >
              <option value="all">Tất cả Platform</option>
              <option value="all">🌐 All</option>
              <option value="android">🤖 Android</option>
              <option value="ios">🍎 iOS</option>
              <option value="windows">💻 Windows</option>
            </select>

            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 130 }}
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Active</option>
              <option value="deprecated">Deprecated</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="table-scroll table-fixed" style={{ minHeight: 565 }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Phiên bản</th>
                <th>Component</th>
                <th>Platform</th>
                <th>Cập nhật</th>
                <th>Link Download</th>
                <th>Ghi chú cập nhật</th>
                <th>Ngày tạo</th>
                <th>Trạng thái</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    <ArrowClockwise size={22} className="spin" style={{ marginBottom: 6 }} />
                    <div>Đang tải phiên bản ứng dụng...</div>
                  </td>
                </tr>
              ) : versions.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    <DeviceMobile size={36} style={{ opacity: 0.4, marginBottom: 8 }} />
                    <div>Không có phiên bản ứng dụng nào.</div>
                  </td>
                </tr>
              ) : (
                versions.map(v => {
                  const vCode = v.versionCode || v.version_code || '1.0.0'
                  const comp = v.component || 'client'
                  const plat = v.platform || 'all'
                  const isMandatory = v.isMandatoryUpdate !== undefined ? v.isMandatoryUpdate : v.is_mandatory_update
                  const download = v.downloadUrl || v.download_url
                  const notes = v.releaseNotes || v.release_notes || '—'
                  const createdAt = v.createdAt || v.created_at

                  return (
                    <tr key={v.id}>
                      <td>
                        <code className="version-tag">
                          v{vCode}
                        </code>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600, color: 'var(--text)', textTransform: 'capitalize' }}>
                          {comp}
                        </span>
                      </td>
                      <td>
                        <PlatformBadge platform={plat} />
                      </td>
                      <td>
                        {isMandatory ? (
                          <span className="badge badge-warning" style={{ fontSize: 11 }}>
                            ⚠️ Bắt buộc
                          </span>
                        ) : (
                          <span className="badge badge-muted" style={{ fontSize: 11 }}>
                            Tùy chọn
                          </span>
                        )}
                      </td>
                      <td>
                        {download ? (
                          <a
                            href={download}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-ghost btn-sm"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', fontSize: 11.5 }}
                            title={download}
                          >
                            <LinkSimple size={13} /> Link tải
                          </a>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: 12 }}>—</span>
                        )}
                      </td>
                      <td>
                        <div className="changelog-cell" title={notes}>
                          {notes}
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                        {createdAt ? new Date(createdAt).toLocaleDateString('vi-VN') : '—'}
                      </td>
                      <td>
                        <StatusBadge status={v.status} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="version-actions" style={{ justifyContent: 'flex-end' }}>
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => openEdit(v)}
                            aria-label={`Sửa v${vCode}`}
                            title="Chỉnh sửa phiên bản"
                          >
                            <PencilSimple size={14} />
                          </button>
                          <button
                            className="btn btn-danger btn-icon btn-sm"
                            onClick={() => setDeleteItem(v)}
                            aria-label={`Xóa v${vCode}`}
                            title="Xóa phiên bản"
                          >
                            <Trash size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination bar */}
        {totalPages > 1 && (
          <div className="pagination-bar">
            <span className="pagination-info">
              Trang {page} / {totalPages} ({total} phiên bản)
            </span>
            <div className="pagination-controls">
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                Trước
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => !saving && setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? `Chỉnh sửa phiên bản v${form.versionCode}` : 'Tạo phiên bản mới'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)} aria-label="Đóng" disabled={saving}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Component <span className="form-required">*</span></label>
                  <select
                    className="form-select"
                    value={form.component}
                    onChange={e => setForm(f => ({ ...f, component: e.target.value }))}
                  >
                    <option value="client">Client</option>
                    <option value="launcher">Launcher</option>
                    <option value="server">Server</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Platform <span className="form-required">*</span></label>
                  <select
                    className="form-select"
                    value={form.platform}
                    onChange={e => setForm(f => ({ ...f, platform: e.target.value }))}
                  >
                    {PLATFORMS.map(p => (
                      <option key={p.value} value={p.value}>
                        {p.icon} {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Version Code <span className="form-required">*</span></label>
                  <input
                    className="form-input"
                    placeholder="VD: 1.0.1"
                    value={form.versionCode}
                    onChange={e => setForm(f => ({ ...f, versionCode: e.target.value }))}
                    style={{ fontFamily: 'var(--mono)' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Trạng thái</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                  >
                    <option value="active">Active</option>
                    <option value="deprecated">Deprecated</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Link tải file cập nhật (Download URL)</label>
                <input
                  className="form-input"
                  placeholder="https://storage.trollarena.com/builds/v1.0.1.apk"
                  value={form.downloadUrl}
                  onChange={e => setForm(f => ({ ...f, downloadUrl: e.target.value }))}
                  style={{ fontFamily: 'var(--mono)' }}
                />
              </div>

              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', userSelect: 'none' }}>
                  <input
                    type="checkbox"
                    checked={form.isMandatoryUpdate}
                    onChange={e => setForm(f => ({ ...f, isMandatoryUpdate: e.target.checked }))}
                    style={{ width: 16, height: 16, accentColor: 'var(--primary)' }}
                  />
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>
                    Bắt buộc cập nhật (isMandatoryUpdate)
                  </span>
                </label>
                <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginTop: 2, paddingLeft: 24 }}>
                  Nếu bật, người chơi phải nâng cấp lên phiên bản này mới có thể tiếp tục chơi game.
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Ghi chú phát hành (Release Notes)</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  placeholder="VD: Cập nhật thêm Map Đấu trường Cổ Đại, sửa lỗi kết nối..."
                  value={form.releaseNotes}
                  onChange={e => setForm(f => ({ ...f, releaseNotes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)} disabled={saving}>
                Hủy
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Đang lưu...' : editItem ? 'Lưu thay đổi' : 'Tạo phiên bản'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteItem && (
        <div className="modal-overlay" onClick={() => !deleting && setDeleteItem(null)}>
          <div className="modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()} role="dialog">
            <div className="modal-header">
              <h2 className="modal-title">Xác nhận xóa phiên bản</h2>
              <button className="modal-close" onClick={() => setDeleteItem(null)} aria-label="Đóng" disabled={deleting}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.5 }}>
                Bạn có chắc chắn muốn xóa phiên bản <strong style={{ color: 'var(--text)' }}>v{deleteItem.versionCode || deleteItem.version_code}</strong> ({deleteItem.component} - {deleteItem.platform})? Hành động này không thể hoàn tác.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeleteItem(null)} disabled={deleting}>
                Hủy
              </button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Đang xóa...' : 'Xóa phiên bản'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
