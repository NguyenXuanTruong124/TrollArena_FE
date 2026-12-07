import { useState, useEffect, useCallback, useRef } from 'react'
import { getFriendlyErrorMessage } from '@/utils/helpers'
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
      console.error('Error loading gem packages:', err.message)
      setPackages([])
      setErrorMsg(getFriendlyErrorMessage(err, 'Unable to load gem packages. Please try again.'))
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
      toast.warning('Please enter package name')
      return
    }
    if (!form.amount_vnd || Number(form.amount_vnd) < 10000) {
      toast.warning('Minimum top-up amount is 10,000 VND')
      return
    }
    if (!form.gem_amount || Number(form.gem_amount) <= 0) {
      toast.warning('Gems amount must be greater than 0')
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
        toast.success(`Updated gem package "${form.name}"`)
      } else {
        await gemPackageService.createGemPackage(payload)
        toast.success(`Added gem package "${form.name}"`)
      }

      setShowAdd(false)
      setEditItem(null)
      fetchPackages()
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Action failed. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(pkg) {
    try {
      await gemPackageService.toggleGemPackageStatus(pkg.id)
      toast.success(`${pkg.is_active ? 'Hidden' : 'Activated'} package "${pkg.name}"`)
      fetchPackages()
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to update package status.'))
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteItem) return
    setDeleting(true)
    try {
      await gemPackageService.deleteGemPackage(deleteItem.id)
      toast.success(`Deleted package "${deleteItem.name}"`)
      setDeleteItem(null)
      fetchPackages()
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to delete gem package.'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Gem Packages Management</h1>
          <p className="page-subtitle">Configure VND top-up tiers and Gems credited to players.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Add Package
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
            <span className="table-title">Package List</span>
            <span className="table-count">{packages.length}</span>
            <div className="search-box">
              <MagnifyingGlass className="search-box-icon" size={14} />
              <input
                type="search"
                placeholder="Search by package name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search packages"
              />
            </div>
          </div>
          <div className="table-toolbar-right">
            <select
              className="form-control status-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Hidden</option>
            </select>
          </div>
        </div>

        <div className="table-scroll table-fixed" style={{ minHeight: 450 }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Package Name</th>
                <th>Price (VND)</th>
                <th>Gems Credited</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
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
                      title="Click to toggle visibility"
                    >
                      {pkg.is_active ? (
                        <>
                          <ToggleRight size={18} weight="fill" className="status-toggle-icon" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <ToggleLeft size={18} weight="fill" className="status-toggle-icon" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>
                  </td>
                  <td>
                    <div className="package-actions">
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        title="Edit"
                        onClick={() => openEdit(pkg)}
                        aria-label={`Edit ${pkg.name}`}
                      >
                        <PencilSimple size={14} />
                      </button>
                      <button
                        className="btn btn-ghost btn-icon btn-sm danger"
                        title="Delete package"
                        onClick={() => setDeleteItem(pkg)}
                        aria-label={`Delete ${pkg.name}`}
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
                    No packages found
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
          title={editItem ? 'Edit Gem Package' : 'Add New Package'}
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
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Add Package'}
              </button>
            </>
          }
        >
          <div className="gem-package-form">
            <div className="form-group">
              <label className="form-label required">Package Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Starter Pack, Bronze Gem Chest..."
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="form-row-grid">
              <div className="form-group">
                <label className="form-label required">Amount (VND)</label>
                <input
                  type="number"
                  step="1000"
                  min="10000"
                  className="form-control"
                  placeholder="20000"
                  value={form.amount_vnd}
                  onChange={(e) => setForm({ ...form, amount_vnd: e.target.value })}
                />
                <span className="field-hint hint-vnd">{formatVND(form.amount_vnd)}</span>
              </div>

              <div className="form-group">
                <label className="form-label required">Gems Credited</label>
                <input
                  type="number"
                  min="1"
                  className="form-control"
                  placeholder="100"
                  value={form.gem_amount}
                  onChange={(e) => setForm({ ...form, gem_amount: e.target.value })}
                />
                <span className="field-hint hint-gem">
                  💎 {Number(form.gem_amount || 0).toLocaleString()} Gems
                </span>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="e.g. Popular pack for beginners..."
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
                <span>Active (Allow players to view and purchase this package)</span>
              </label>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Xác nhận Xóa */}
      {deleteItem && (
        <Modal
          title="Confirm Delete Package"
          onClose={() => setDeleteItem(null)}
          footer={
            <>
              <button
                className="btn btn-secondary"
                onClick={() => setDeleteItem(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={handleDeleteConfirm}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete Package'}
              </button>
            </>
          }
        >
          <div className="delete-warning">
            Are you sure you want to delete package <strong>"{deleteItem.name}"</strong>?
            This action permanently removes it from the system.
          </div>
        </Modal>
      )}
    </>
  )
}
