import { useState, useEffect, useCallback } from 'react'
import { Plus, PencilSimple, Trash, MagnifyingGlass, X, Eye, EyeSlash, WarningCircle, ArrowClockwise } from '@phosphor-icons/react'
import { itemService, categoryService } from '@/services'
import { useToastContext } from '@/context/ToastContext'
import { getFriendlyErrorMessage } from '@/utils/helpers'
import './ItemsPage.css'

const PAGE_SIZE = 10

function StatusBadge({ status, isActive: isActiveProp }) {
  const isActive = isActiveProp !== undefined
    ? (isActiveProp === true || isActiveProp === 'active')
    : (status === 'active' || status === true)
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

export default function ItemsPage() {
  const toast = useToastContext()
  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [deleteItem, setDeleteItem] = useState(null)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    name: '',
    categoryId: '',
    price: 500,
    currencyType: 'coins',
    stock: 100,
    status: 'active',
  })

  const fetchItems = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const [itemsRes, catsRes] = await Promise.all([
        itemService.getItems(),
        categoryService.getCategories(),
      ])
      if (itemsRes && (itemsRes.data || Array.isArray(itemsRes))) {
        setItems(itemsRes.data || itemsRes)
      } else {
        throw new Error('Invalid items data')
      }
      if (catsRes && (catsRes.data || Array.isArray(catsRes))) {
        const cats = catsRes.data || catsRes
        setCategories(cats)
        if (cats.length > 0) setForm(f => ({ ...f, categoryId: f.categoryId || cats[0].id }))
      }
    } catch (err) {
      console.error('Error loading items:', err.message)
      setItems([])
      setErrorMsg(getFriendlyErrorMessage(err, 'Unable to load items. Please try again.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  const filtered = items.filter((item) => {
    const q = search.toLowerCase()
    const nameMatch = item.name.toLowerCase().includes(q)
    const catMatch =
      catFilter === 'all' ||
      item.category === catFilter ||
      item.categoryId === catFilter ||
      item.category_id === catFilter ||
      item.categories?.id === catFilter ||
      item.categories?.name === catFilter
    const active = item.is_active ?? item.isActive ?? (item.status === 'active') ?? true
    const statusMatch =
      statusFilter === 'all' ||
      (statusFilter === 'active' && Boolean(active)) ||
      (statusFilter === 'disabled' && !active)
    return nameMatch && catMatch && statusMatch
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function openAdd() {
    setForm({
      name: '',
      categoryId: categories[0]?.id || '',
      price: 500,
      currencyType: 'coins',
      stock: 100,
      status: 'active',
    })
    setEditItem(null)
    setShowModal(true)
  }

  function openEdit(item) {
    const active = item.is_active ?? item.isActive ?? (item.status === 'active') ?? true
    setForm({
      name: item.name,
      categoryId: item.categoryId || item.category_id || item.categories?.id || categories[0]?.id || '',
      price: item.price,
      currencyType: item.currencyType || item.currency_type || 'coins',
      stock: item.stock || 100,
      status: active ? 'active' : 'disabled',
    })
    setEditItem(item)
    setShowModal(true)
  }

  async function handleSave() {
    if (!form.name.trim()) {
      toast.warning('Please enter item name')
      return
    }

    setSaving(true)
    try {
      if (editItem) {
        await itemService.updateItem(editItem.id, {
          name: form.name,
          categoryId: form.categoryId,
          price: Number(form.price),
          currencyType: form.currencyType,
          isActive: form.status === 'active',
        })
        toast.success(`Item "${form.name}" updated successfully`)
      } else {
        await itemService.createItem({
          name: form.name,
          categoryId: form.categoryId,
          price: Number(form.price),
          currencyType: form.currencyType,
          isActive: form.status === 'active',
        })
        toast.success(`Item "${form.name}" added successfully`)
      }
      setShowModal(false)
      fetchItems()
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to save item.'))
    } finally {
      setSaving(false)
    }
  }

  async function handleDisable(item) {
    try {
      await itemService.disableItem(item.id)
      toast.success(`Disabled item "${item.name}"`)
      fetchItems()
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to disable item.'))
    }
    setDeleteItem(null)
  }

  async function handleToggleStatus(item) {
    const currentActive = item.is_active ?? item.isActive ?? (item.status === 'active') ?? true
    const nextActive = !currentActive
    try {
      await itemService.updateItem(item.id, { isActive: nextActive })
      toast.success(
        nextActive
          ? `Enabled item "${item.name}" in Shop`
          : `Hidden item "${item.name}" from Shop`
      )
      fetchItems()
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to update item status.'))
    }
  }

  const fmtPrice = (v, curr = 'coins') =>
    curr === 'gems' ? `💎 ${Number(v).toLocaleString()} Gems` : `🪙 ${Number(v).toLocaleString()} Coins`

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Item Management</h1>
          <p className="page-subtitle">Manage skins, costumes, weapons, and prices in game.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Add Item
          </button>
        </div>
      </div>

      {errorMsg && !loading && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          <WarningCircle size={18} weight="fill" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Filters */}
      <div className="items-filter-bar">
        <div className="tabs">
          <button
            className={`tab-btn ${catFilter === 'all' ? 'active' : ''}`}
            onClick={() => {
              setCatFilter('all')
              setPage(1)
            }}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              className={`tab-btn ${catFilter === c.name || catFilter === c.id ? 'active' : ''}`}
              onClick={() => {
                setCatFilter(c.name)
                setPage(1)
              }}
            >
              {c.name}
            </button>
          ))}
        </div>
        <select
          className="form-select items-filter-select"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="disabled">Hidden</option>
        </select>
      </div>

      <div className="table-container">
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <span className="table-title">Item List</span>
            <span className="table-count">{filtered.length}</span>
            <div className="search-box">
              <MagnifyingGlass className="search-box-icon" size={14} />
              <input
                type="search"
                placeholder="Search items..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                aria-label="Search item"
              />
            </div>
          </div>
        </div>

        <div className="table-scroll table-fixed" style={{ minHeight: 565 }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Item Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Created At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    <ArrowClockwise size={20} className="spin" style={{ marginRight: 8, verticalAlign: 'middle' }} />
                    Loading items...
                  </td>
                </tr>
              ) : paged.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="item-cell-info">
                      <div
                        className="item-avatar-icon"
                        style={{
                          background: `linear-gradient(135deg, hsl(${Math.abs(String(item.id).charCodeAt(0) * 47) % 360},70%,45%), hsl(${Math.abs(String(item.id).charCodeAt(0) * 47 + 60) % 360},70%,55%))`,
                        }}
                      >
                        ⚔️
                      </div>
                      <span className="item-name-text">{item.name}</span>
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-info">{item.categories?.name || item.category || '—'}</span>
                  </td>
                  <td className="item-price">{fmtPrice(item.price, item.currencyType || item.currency_type)}</td>
                  <td>
                    {(item.stock || 100) < 50 ? (
                      <span className="stock-warning">⚠️ {item.stock || 100}</span>
                    ) : (
                      <span className="stock-normal">{item.stock || 100}</span>
                    )}
                  </td>
                  <td>
                    <StatusBadge isActive={item.is_active ?? item.isActive ?? (item.status === 'active')} />
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
                    {item.created_at ? new Date(item.created_at).toLocaleDateString('en-US') : (item.createdAt || '—')}
                  </td>
                  <td>
                    <div className="item-actions">
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => handleToggleStatus(item)}
                        aria-label={(item.is_active ?? item.isActive ?? (item.status === 'active') ?? true) ? `Hide ${item.name}` : `Show ${item.name}`}
                        title={(item.is_active ?? item.isActive ?? (item.status === 'active') ?? true) ? 'Hide from game Shop' : 'Show in game Shop'}
                        style={{ color: (item.is_active ?? item.isActive ?? (item.status === 'active') ?? true) ? 'var(--text-muted)' : 'var(--warning)' }}
                      >
                        {(item.is_active ?? item.isActive ?? (item.status === 'active') ?? true) ? (
                          <EyeSlash size={14} />
                        ) : (
                          <Eye size={14} />
                        )}
                      </button>
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => openEdit(item)}
                        aria-label={`Edit ${item.name}`}
                        title="Edit item"
                      >
                        <PencilSimple size={14} />
                      </button>
                      <button
                        className="btn btn-danger btn-icon btn-sm"
                        onClick={() => setDeleteItem(item)}
                        aria-label={`Disable ${item.name}`}
                        title="Disable item"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paged.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-dim)' }}>
                    No items found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span className="pagination-info">
            Page {page} of {totalPages} ({filtered.length} items)
          </span>
          <div className="pagination-controls">
            <button
              className="page-btn"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Previous page"
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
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
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Item' : 'Add New Item'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">
                  Item Name <span className="form-required">*</span>
                </label>
                <input
                  className="form-input"
                  placeholder="Golden Troll Hammer..."
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={form.categoryId}
                  onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                >
                  {categories.length === 0 ? (
                    <option value="">-- Loading categories --</option>
                  ) : (
                    categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Price</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Currency Type</label>
                  <select
                    className="form-select"
                    value={form.currencyType}
                    onChange={(e) => setForm((f) => ({ ...f, currencyType: e.target.value }))}
                  >
                    <option value="coins">🪙 Gold (Coins)</option>
                    <option value="gems">💎 Gems</option>
                  </select>
                </div>
              </div>

              <div className="form-group" style={{ marginTop: 12 }}>
                <label className="form-label">Sale Status</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                >
                  <option value="active">🟢 Active (Visible in game)</option>
                  <option value="disabled">🔴 Hidden (Not visible in game)</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : editItem ? 'Save Changes' : 'Create Item'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Disable Modal */}
      {deleteItem && (
        <div className="modal-overlay" onClick={() => setDeleteItem(null)}>
          <div className="modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()} role="dialog">
            <div className="modal-header">
              <h2 className="modal-title">Disable Item Sale</h2>
              <button className="modal-close" onClick={() => setDeleteItem(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
                Are you sure you want to disable selling item{' '}
                <strong style={{ color: 'var(--text)' }}>"{deleteItem.name}"</strong>?
              </p>
              <p style={{ color: 'var(--text-dim)', fontSize: 12.5, marginTop: 8 }}>
                The item will be hidden from the store and players won't be able to purchase it.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeleteItem(null)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={() => handleDisable(deleteItem)}>
                Disable Now
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
