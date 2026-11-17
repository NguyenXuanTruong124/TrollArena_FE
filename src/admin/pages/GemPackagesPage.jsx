import { useState, useEffect, useCallback } from 'react'
import {
  Plus,
  PencilSimple,
  Trash,
  MagnifyingGlass,
  X,
  WarningCircle,
  ToggleLeft,
  ToggleRight,
  Coins,
} from '@phosphor-icons/react'
import { gemPackageService } from '@/services'
import { useToastContext } from '@/context/ToastContext'
import './GemPackagesPage.css'

function Modal({ title, onClose, children, footer }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Đóng">
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  )
}

function formatVND(val) {
  if (val === undefined || val === null) return '0 ₫'
  return Number(val).toLocaleString('vi-VN') + ' ₫'
}

export default function GemPackagesPage() {
  const toast = useToastContext()
  const [packages, setPackages] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // all, active, inactive
  const [showAdd, setShowAdd] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [deleteItem, setDeleteItem] = useState(null)

  const [form, setForm] = useState({
    name: '',
    amount_vnd: 20000,
    gem_amount: 100,
    description: '',
    is_active: true,
  })

  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  const fetchPackages = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const params = {}
      if (search.trim()) params.search = search.trim()
      if (statusFilter !== 'all') params.status = statusFilter

      const res = await gemPackageService.getAdminGemPackages(params)
      const data = res?.data || res
      if (Array.isArray(data)) {
        setPackages(data)
      } else {
        setPackages([])
      }
    } catch (err) {
      console.error('Lỗi khi tải gói nạp:', err.message)
      setPackages([])
      setErrorMsg(err.response?.data?.message || err.message || 'Không thể kết nối máy chủ.')
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter])

  useEffect(() => {
    fetchPackages()
  }, [fetchPackages])

  function openAdd() {
    setForm({
      name: '',
      amount_vnd: 20000,
      gem_amount: 100,
      description: '',
      is_active: true,
    })
    setShowAdd(true)
  }

  function openEdit(item) {
    setForm({
      name: item.name,
      amount_vnd: item.amount_vnd,
      gem_amount: item.gem_amount,
      description: item.description || '',
      is_active: item.is_active ?? true,
    })
    setEditItem(item)
  }

  async function handleSave() {
    if (!form.name.trim()) {
      toast.warning('Vui lòng nhập tên gói nạp')
      return
    }
    if (!form.amount_vnd || Number(form.amount_vnd) < 10000) {
      toast.warning('Số tiền nạp tối thiểu là 10.000 VNĐ')
      return
    }
    if (!form.gem_amount || Number(form.gem_amount) <= 0) {
      toast.warning('Số Gems nhận được phải lớn hơn 0')
      return
    }

    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        amount_vnd: Number(form.amount_vnd),
        gem_amount: Number(form.gem_amount),
        description: form.description.trim() || undefined,
        is_active: Boolean(form.is_active),
      }

      if (editItem) {
        await gemPackageService.updateGemPackage(editItem.id, payload)
        toast.success(`Đã cập nhật gói nạp "${form.name}"`)
      } else {
        await gemPackageService.createGemPackage(payload)
        toast.success(`Đã thêm gói nạp "${form.name}"`)
      }

      setShowAdd(false)
      setEditItem(null)
      fetchPackages()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Thao tác không thành công')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(pkg) {
    try {
      await gemPackageService.toggleGemPackageStatus(pkg.id)
      toast.success(`Đã ${pkg.is_active ? 'ẩn' : 'kích hoạt'} gói "${pkg.name}"`)
      fetchPackages()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Không thể đổi trạng thái')
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteItem) return
    setDeleting(true)
    try {
      await gemPackageService.deleteGemPackage(deleteItem.id)
      toast.success(`Đã xóa gói nạp "${deleteItem.name}"`)
      setDeleteItem(null)
      fetchPackages()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Không thể xóa gói nạp')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Quản lý Gói nạp Gems</h1>
          <p className="page-subtitle">Thiết lập các mốc nạp tiền VNĐ và số lượng Gems người chơi nhận được.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Thêm gói nạp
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
            <span className="table-title">Danh sách gói nạp</span>
            <span className="table-count">{packages.length}</span>
            <div className="search-box">
              <MagnifyingGlass className="search-box-icon" size={14} />
              <input
                type="search"
                placeholder="Tìm theo tên gói..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Tìm kiếm gói nạp"
              />
            </div>
          </div>
          <div className="table-toolbar-right">
            <select
              className="form-control status-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang kích hoạt</option>
              <option value="inactive">Đã ẩn</option>
            </select>
          </div>
        </div>

        <div className="table-scroll table-fixed" style={{ minHeight: 450 }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tên gói</th>
                <th>Giá VNĐ</th>
                <th>Gems nhận</th>
                <th>Mô tả</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {packages.map((pkg) => (
                <tr key={pkg.id}>
                  <td>
                    <div className="package-title-cell">
                      <span className="package-icon">💎</span>
                      <span className="package-name-text">{pkg.name}</span>
                    </div>
                  </td>
                  <td>
                    <span className="price-tag">{formatVND(pkg.amount_vnd)}</span>
                  </td>
                  <td>
                    <span className="gem-tag">
                      +{Number(pkg.gem_amount).toLocaleString()} Gems
                    </span>
                  </td>
                  <td>
                    <div className="description-cell">{pkg.description || '—'}</div>
                  </td>
                  <td>
                    <button
                      className={`status-pill ${pkg.is_active ? 'active' : 'inactive'}`}
                      onClick={() => handleToggle(pkg)}
                      title="Bấm để bật/tắt hiển thị"
                    >
                      {pkg.is_active ? (
                        <>
                          <ToggleRight size={18} weight="fill" className="status-toggle-icon" />
                          <span>Kích hoạt</span>
                        </>
                      ) : (
                        <>
                          <ToggleLeft size={18} weight="fill" className="status-toggle-icon" />
                          <span>Đã ẩn</span>
                        </>
                      )}
                    </button>
                  </td>
                  <td>
                    <div className="package-actions">
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        title="Chỉnh sửa"
                        onClick={() => openEdit(pkg)}
                        aria-label={`Chỉnh sửa ${pkg.name}`}
                      >
                        <PencilSimple size={14} />
                      </button>
                      <button
                        className="btn btn-ghost btn-icon btn-sm danger"
                        title="Xóa gói"
                        onClick={() => setDeleteItem(pkg)}
                        aria-label={`Xóa ${pkg.name}`}
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {packages.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} className="table-empty-state">
                    Không tìm thấy gói nạp nào
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Thêm / Sửa */}
      {(showAdd || editItem) && (
        <Modal
          title={editItem ? 'Chỉnh sửa gói nạp' : 'Thêm gói nạp mới'}
          onClose={() => {
            setShowAdd(false)
            setEditItem(null)
          }}
          footer={
            <>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowAdd(false)
                  setEditItem(null)
                }}
                disabled={saving}
              >
                Hủy
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Đang lưu...' : editItem ? 'Cập nhật' : 'Thêm gói'}
              </button>
            </>
          }
        >
          <div className="gem-package-form">
            <div className="form-group">
              <label className="form-label required">Tên gói nạp</label>
              <input
                type="text"
                className="form-control"
                placeholder="VD: Gói Tân Thủ, Rương Gems Đồng..."
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="form-row-grid">
              <div className="form-group">
                <label className="form-label required">Số tiền VNĐ</label>
                <input
                  type="number"
                  step="1000"
                  min="10000"
                  className="form-control"
                  placeholder="20000"
                  value={form.amount_vnd}
                  onChange={(e) => setForm({ ...form, amount_vnd: e.target.value })}
                />
                <span className="field-hint">{formatVND(form.amount_vnd)}</span>
              </div>

              <div className="form-group">
                <label className="form-label required">Gems nhận được</label>
                <input
                  type="number"
                  min="1"
                  className="form-control"
                  placeholder="100"
                  value={form.gem_amount}
                  onChange={(e) => setForm({ ...form, gem_amount: e.target.value })}
                />
                <span className="field-hint">
                  💎 {Number(form.gem_amount || 0).toLocaleString()} Gems
                </span>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Mô tả gói nạp</label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="VD: Gói phổ biến cho tân thủ..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="form-group checkbox-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
                <span>Kích hoạt (Cho phép người chơi nhìn thấy và nạp gói này)</span>
              </label>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Xác nhận Xóa */}
      {deleteItem && (
        <Modal
          title="Xác nhận xóa gói nạp"
          onClose={() => setDeleteItem(null)}
          footer={
            <>
              <button
                className="btn btn-secondary"
                onClick={() => setDeleteItem(null)}
                disabled={deleting}
              >
                Hủy
              </button>
              <button
                className="btn btn-danger"
                onClick={handleDeleteConfirm}
                disabled={deleting}
              >
                {deleting ? 'Đang xóa...' : 'Xóa gói'}
              </button>
            </>
          }
        >
          <div className="delete-warning">
            Bạn có chắc chắn muốn xóa gói nạp <strong>"{deleteItem.name}"</strong>?
            Hành động này sẽ xóa vĩnh viễn gói nạp khỏi hệ thống.
          </div>
        </Modal>
      )}
    </>
  )
}
