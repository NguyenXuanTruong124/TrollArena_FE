import { useState, useEffect, useCallback } from 'react'
import { Plus, PencilSimple, Trash, MagnifyingGlass, X, CaretUp, CaretDown, ArrowClockwise, WarningCircle } from '@phosphor-icons/react'
import { categoryService } from '@/services'
import { useToastContext } from '@/context/ToastContext'
import './CategoriesPage.css'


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

export default function CategoriesPage() {
  const toast = useToastContext()
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [deleteItem, setDeleteItem] = useState(null)
  const [form, setForm] = useState({ name: '', slug: '', description: '' })
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  const fetchCategories = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await categoryService.getCategories()
      if (res && (res.data || Array.isArray(res))) {
        setCategories(res.data || res)
      } else {
        throw new Error('Dữ liệu không hợp lệ')
      }
    } catch (err) {
      console.error('Lỗi khi tải danh mục:', err.message)
      setCategories([])
      setErrorMsg(err.response?.data?.message || err.message || 'Không thể kết nối tới máy chủ.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  const filtered = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.slug && c.slug.toLowerCase().includes(search.toLowerCase()))
  )

  function openAdd() {
    setForm({ name: '', slug: '', description: '' })
    setShowAdd(true)
  }

  function openEdit(item) {
    setForm({ name: item.name, slug: item.slug || '', description: item.description || '' })
    setEditItem(item)
  }

  async function handleSave() {
    if (!form.name.trim()) {
      toast.warning('Vui lòng nhập tên danh mục')
      return
    }

    setSaving(true)
    try {
      if (editItem) {
        await categoryService.updateCategory(editItem.id, {
          name: form.name,
          description: form.description,
          isActive: true,
        })
        toast.success(`Đã cập nhật danh mục "${form.name}" thành công`)
      } else {
        await categoryService.createCategory({
          name: form.name,
          description: form.description,
          isActive: true,
        })
        toast.success(`Đã thêm danh mục "${form.name}" thành công`)
      }
      setShowAdd(false)
      setEditItem(null)
      fetchCategories()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Không thể lưu danh mục')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Danh mục vật phẩm</h1>
          <p className="page-subtitle">Quản lý các nhóm phân loại item trong cửa hàng game.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Thêm danh mục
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
            <span className="table-title">Danh sách phân loại</span>
            <span className="table-count">{filtered.length}</span>
            <div className="search-box">
              <MagnifyingGlass className="search-box-icon" size={14} />
              <input
                type="search"
                placeholder="Tìm danh mục..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Tìm kiếm danh mục"
              />
            </div>
          </div>
        </div>

        <div className="table-scroll table-fixed" style={{ minHeight: 565 }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tên danh mục</th>
                <th>Mô tả</th>
                <th>Số lượng items</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((cat) => (
                <tr key={cat.id}>
                  <td style={{ fontWeight: 600, color: 'var(--text)' }}>{cat.name}</td>
                  <td>
                    <div className="description-cell">{cat.description || '—'}</div>
                  </td>
                  <td>
                    <span className="badge badge-purple items-count-badge">{cat.itemCount ?? 0} items</span>
                  </td>
                  <td>
                    <div className="category-actions">
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        title="Chỉnh sửa"
                        onClick={() => openEdit(cat)}
                        aria-label={`Chỉnh sửa ${cat.name}`}
                      >
                        <PencilSimple size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="table-empty-state">
                    Không tìm thấy danh mục nào
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <Modal
          title="Thêm danh mục"
          onClose={() => setShowAdd(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setShowAdd(false)}>
                Hủy
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu danh mục'}
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">
              Tên danh mục <span className="form-required">*</span>
            </label>
            <input
              className="form-input"
              placeholder="Vũ khí, Trang phục..."
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              autoFocus
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Mô tả</label>
            <textarea
              className="form-textarea"
              placeholder="Mô tả về danh mục này..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              style={{ minHeight: 80 }}
            />
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {editItem && (
        <Modal
          title="Chỉnh sửa danh mục"
          onClose={() => setEditItem(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setEditItem(null)}>
                Hủy
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">
              Tên danh mục <span className="form-required">*</span>
            </label>
            <input
              className="form-input"
              placeholder="Vũ khí, Trang phục..."
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              autoFocus
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Mô tả</label>
            <textarea
              className="form-textarea"
              placeholder="Mô tả về danh mục này..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              style={{ minHeight: 80 }}
            />
          </div>
        </Modal>
      )}
    </>
  )
}
