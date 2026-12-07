import { useState, useEffect, useCallback, useRef } from 'react'
import { getFriendlyErrorMessage } from '@/utils/helpers'
import {
  Plus,
  PencilSimple,
  MagnifyingGlass,
  X,
  Eye,
  EyeSlash,
  WarningCircle,
} from '@phosphor-icons/react'
import { categoryService } from '@/services'
import { useToastContext } from '@/context/ToastContext'
import './CategoriesPage.css'

function StatusBadge({ isActive }) {
  return isActive ? (
    <span className="badge badge-success">
      <span className="badge-dot" style={{ background: 'var(--success)' }} />
      Active
    </span>
  ) : (
    <span className="badge badge-muted">
      <span className="badge-dot" style={{ background: 'var(--text-dim)' }} />
      Hidden
    </span>
  )
}

function Modal({ title, onClose, children, footer }) {
  const isMouseDownOnBackdrop = useRef(false)

  const handleMouseDown = (e) => {
    isMouseDownOnBackdrop.current = (e.target === e.currentTarget)
  }

  const handleMouseUp = (e) => {
    // Only close if BOTH mousedown AND mouseup occurred directly on the backdrop overlay
    // Prevents accidental modal close when dragging mouse to select text or pasting from clipboard
    if (isMouseDownOnBackdrop.current && e.target === e.currentTarget) {
      onClose()
    }
    isMouseDownOnBackdrop.current = false
  }

  return (
    <div
      className="modal-overlay"
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    >
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">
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
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'active' | 'inactive'
  const [showAdd, setShowAdd] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [form, setForm] = useState({ name: '', description: '', isActive: true })
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  const fetchCategories = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await categoryService.getCategories({ all: true })
      if (res && (res.data || Array.isArray(res))) {
        setCategories(res.data || res)
      } else {
        throw new Error('Invalid data')
      }
    } catch (err) {
      console.error('Error loading categories:', err.message)
      setCategories([])
      setErrorMsg(getFriendlyErrorMessage(err, 'Unable to load categories. Please try again.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  const filtered = categories.filter((c) => {
    const isActive = c.isActive ?? c.is_active ?? true
    const nameMatch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.description && c.description.toLowerCase().includes(search.toLowerCase()))
    const statusMatch =
      statusFilter === 'all' ||
      (statusFilter === 'active' && isActive) ||
      (statusFilter === 'inactive' && !isActive)

    return nameMatch && statusMatch
  })

  function openAdd() {
    setForm({ name: '', description: '', isActive: true })
    setShowAdd(true)
  }

  function openEdit(item) {
    const active = item.isActive ?? item.is_active ?? true
    setForm({
      name: item.name,
      description: item.description || '',
      isActive: active,
    })
    setEditItem(item)
  }

  async function handleToggleStatus(cat) {
    const currentActive = cat.isActive ?? cat.is_active ?? true
    const nextActive = !currentActive
    try {
      await categoryService.updateCategory(cat.id, { isActive: nextActive })
      toast.success(
        nextActive
          ? `Category "${cat.name}" has been enabled`
          : `Category "${cat.name}" has been hidden from Shop`
      )
      fetchCategories()
    } catch (err) {
      toast.error(
        getFriendlyErrorMessage(err, 'Failed to update category status.')
      )
    }
  }

  async function handleSave() {
    if (!form.name.trim()) {
      toast.warning('Please enter category name')
      return
    }

    setSaving(true)
    try {
      if (editItem) {
        await categoryService.updateCategory(editItem.id, {
          name: form.name.trim(),
          description: form.description?.trim() || '',
          isActive: form.isActive,
        })
        toast.success(`Category "${form.name}" updated successfully`)
      } else {
        await categoryService.createCategory({
          name: form.name.trim(),
          description: form.description?.trim() || '',
          isActive: form.isActive,
        })
        toast.success(`Category "${form.name}" added successfully`)
      }
      setShowAdd(false)
      setEditItem(null)
      fetchCategories()
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to save category.'))
    } finally {
      setSaving(false)
    }
  }

  const activeCount = categories.filter((c) => c.isActive ?? c.is_active ?? true).length
  const inactiveCount = categories.length - activeCount

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Item Categories</h1>
          <p className="page-subtitle">Manage item categories and visibility in the game store.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Add Category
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
            <span className="table-title">Category List</span>
            <span className="table-count">{filtered.length}</span>

            {/* Filter Tabs */}
            <div className="category-status-tabs">
              <button
                type="button"
                className={`cat-tab-btn ${statusFilter === 'all' ? 'active' : ''}`}
                onClick={() => setStatusFilter('all')}
              >
                All ({categories.length})
              </button>
              <button
                type="button"
                className={`cat-tab-btn ${statusFilter === 'active' ? 'active' : ''}`}
                onClick={() => setStatusFilter('active')}
              >
                Active ({activeCount})
              </button>
              <button
                type="button"
                className={`cat-tab-btn ${statusFilter === 'inactive' ? 'active' : ''}`}
                onClick={() => setStatusFilter('inactive')}
              >
                Hidden ({inactiveCount})
              </button>
            </div>

            <div className="search-box">
              <MagnifyingGlass className="search-box-icon" size={14} />
              <input
                type="search"
                placeholder="Search categories..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search categories"
              />
            </div>
          </div>
        </div>

        <div className="table-scroll table-fixed" style={{ minHeight: 565 }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Category Name</th>
                <th>Description</th>
                <th>Item Count</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((cat) => {
                const isActive = cat.isActive ?? cat.is_active ?? true
                return (
                  <tr key={cat.id} className={!isActive ? 'row-inactive' : ''}>
                    <td style={{ fontWeight: 600, color: 'var(--text)' }}>
                      <div className="cat-name-cell">
                        <span>{cat.name}</span>
                      </div>
                    </td>
                    <td>
                      <div className="description-cell">{cat.description || '—'}</div>
                    </td>
                    <td>
                      <span className="badge badge-purple items-count-badge">
                        {cat.itemCount ?? 0} items
                      </span>
                    </td>
                    <td>
                      <StatusBadge isActive={isActive} />
                    </td>
                    <td>
                      <div className="category-actions">
                        <button
                          type="button"
                          className={`btn btn-ghost btn-icon btn-sm ${
                            isActive ? 'btn-action-visible' : 'btn-action-hidden'
                          }`}
                          title={isActive ? 'Click to hide category from Shop' : 'Click to show category in Shop'}
                          onClick={() => handleToggleStatus(cat)}
                          aria-label={isActive ? `Hide ${cat.name}` : `Show ${cat.name}`}
                        >
                          {isActive ? <Eye size={15} /> : <EyeSlash size={15} />}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm"
                          title="Edit category"
                          onClick={() => openEdit(cat)}
                          aria-label={`Edit ${cat.name}`}
                        >
                          <PencilSimple size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="table-empty-state">
                    No matching categories found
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
          title="Add Category"
          onClose={() => setShowAdd(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setShowAdd(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Category'}
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">
              Category Name <span className="form-required">*</span>
            </label>
            <input
              className="form-input"
              placeholder="Weapons, Skins..."
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              autoFocus
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              placeholder="Description for this category..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              style={{ minHeight: 80 }}
            />
          </div>

          <div className="form-group">
            <label className="cat-toggle-control">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              />
              <span className="cat-switch" />
              <span className="cat-toggle-text">
                {form.isActive ? 'Visible in Shop' : 'Hidden from Shop'}
              </span>
            </label>
            <p className="form-hint" style={{ marginTop: 4 }}>
              When disabled, this category will be temporarily hidden from the game and web shop.
            </p>
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {editItem && (
        <Modal
          title="Edit Category"
          onClose={() => setEditItem(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setEditItem(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">
              Category Name <span className="form-required">*</span>
            </label>
            <input
              className="form-input"
              placeholder="Weapons, Skins..."
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              autoFocus
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              placeholder="Description for this category..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              style={{ minHeight: 80 }}
            />
          </div>

          <div className="form-group">
            <label className="cat-toggle-control">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              />
              <span className="cat-switch" />
              <span className="cat-toggle-text">
                {form.isActive ? 'Visible in Shop' : 'Hidden from Shop'}
              </span>
            </label>
            <p className="form-hint" style={{ marginTop: 4 }}>
              When disabled, this category will be temporarily hidden from the game and web shop.
            </p>
          </div>
        </Modal>
      )}
    </>
  )
}
