import { useState, useEffect, useCallback } from 'react'
import { Plus, PencilSimple, Trash, MagnifyingGlass, X, Eye, WarningCircle, ArrowClockwise } from '@phosphor-icons/react'
import { itemService, categoryService } from '@/services'
import { useToastContext } from '@/context/ToastContext'
import './ItemsPage.css'

const PAGE_SIZE = 10

function StatusBadge({ status }) {
  const isActive = status === 'active' || status === true
  return isActive ? (
    <span className="badge badge-success">
      <span className="badge-dot" style={{ background: 'var(--success)' }} />
      Hiển thị
    </span>
  ) : (
    <span className="badge badge-muted">
      <span className="badge-dot" style={{ background: 'var(--text-dim)' }} />
      Đã ẩn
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
    itemType: 'weapon',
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
        throw new Error('Dữ liệu items không hợp lệ')
      }
      if (catsRes && (catsRes.data || Array.isArray(catsRes))) {
        const cats = catsRes.data || catsRes
        setCategories(cats)
        if (cats.length > 0) setForm(f => ({ ...f, categoryId: f.categoryId || cats[0].id }))
      }
    } catch (err) {
      console.error('Lỗi khi tải vật phẩm:', err.message)
      setItems([])
      setErrorMsg(err.response?.data?.message || err.message || 'Không thể kết nối tới máy chủ.')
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
    const catMatch = catFilter === 'all' || item.category === catFilter || item.categoryId === catFilter
    const statusMatch =
      statusFilter === 'all' ||
      (statusFilter === 'active' && (item.status === 'active' || item.isActive)) ||
      (statusFilter === 'disabled' && (item.status === 'disabled' || item.isActive === false))
    return nameMatch && catMatch && statusMatch
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function openAdd() {
    setForm({
      name: '',
      categoryId: categories[0]?.id || '',
      itemType: 'weapon',
      price: 500,
      currencyType: 'coins',
      stock: 100,
      status: 'active',
    })
    setEditItem(null)
    setShowModal(true)
  }

  function openEdit(item) {
    setForm({
      name: item.name,
      categoryId: item.categoryId || categories[0]?.id || '',
      itemType: item.itemType || 'weapon',
      price: item.price,
      currencyType: item.currencyType || 'coins',
      stock: item.stock || 100,
      status: item.status === 'disabled' || item.isActive === false ? 'disabled' : 'active',
    })
    setEditItem(item)
    setShowModal(true)
  }

  async function handleSave() {
    if (!form.name.trim()) {
      toast.warning('Vui lòng nhập tên vật phẩm')
      return
    }

    setSaving(true)
    try {
      if (editItem) {
        await itemService.updateItem(editItem.id, {
          name: form.name,
          categoryId: form.categoryId,
          itemType: form.itemType,
          price: Number(form.price),
          currencyType: form.currencyType,
          isActive: form.status === 'active',
        })
        toast.success(`Đã cập nhật vật phẩm "${form.name}" thành công`)
      } else {
        await itemService.createItem({
          name: form.name,
          categoryId: form.categoryId,
          itemType: form.itemType,
          price: Number(form.price),
          currencyType: form.currencyType,
          isActive: form.status === 'active',
        })
        toast.success(`Đã thêm vật phẩm "${form.name}" thành công`)
      }
      setShowModal(false)
      fetchItems()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Lỗi khi lưu vật phẩm')
    } finally {
      setSaving(false)
    }
  }

  async function handleDisable(item) {
    try {
      await itemService.disableItem(item.id)
      toast.success(`Đã vô hiệu hóa vật phẩm "${item.name}"`)
      fetchItems()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Lỗi khi vô hiệu hóa')
    }
    setDeleteItem(null)
  }

  const fmtPrice = (v, curr = 'coins') =>
    curr === 'gems' ? `💎 ${Number(v).toLocaleString()} Gems` : `🪙 ${Number(v).toLocaleString()} Coins`

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Quản lý vật phẩm</h1>
          <p className="page-subtitle">Quản lý skin, trang phục, vũ khí và giá bán trong game.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Thêm vật phẩm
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
            Tất cả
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
          aria-label="Lọc theo trạng thái"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Hiển thị</option>
          <option value="disabled">Ẩn</option>
        </select>
      </div>

      <div className="table-container">
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <span className="table-title">Danh sách vật phẩm</span>
            <span className="table-count">{filtered.length}</span>
            <div className="search-box">
              <MagnifyingGlass className="search-box-icon" size={14} />
              <input
                type="search"
                placeholder="Tìm tên item..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                aria-label="Tìm item"
              />
            </div>
          </div>
        </div>

        <div className="table-scroll table-fixed" style={{ minHeight: 565 }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tên vật phẩm</th>
                <th>Phân loại</th>
                <th>Giá bán</th>
                <th>Tồn kho</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    <ArrowClockwise size={20} className="spin" style={{ marginRight: 8, verticalAlign: 'middle' }} />
                    Đang tải vật phẩm...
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
                    <span className="badge badge-info">{item.category || item.item_type || 'Weapon'}</span>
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
                    <StatusBadge status={item.status} />
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>{item.createdAt || '—'}</td>
                  <td>
                    <div className="item-actions">
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => openEdit(item)}
                        aria-label={`Sửa ${item.name}`}
                      >
                        <PencilSimple size={14} />
                      </button>
                      <button
                        className="btn btn-danger btn-icon btn-sm"
                        onClick={() => setDeleteItem(item)}
                        aria-label={`Vô hiệu hóa ${item.name}`}
                        title="Vô hiệu hóa vật phẩm"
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
                    Không tìm thấy item nào
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span className="pagination-info">
            Trang {page} / {totalPages} ({filtered.length} items)
          </span>
          <div className="pagination-controls">
            <button
              className="page-btn"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Trang trước"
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
              aria-label="Trang sau"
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
              <h2 className="modal-title">{editItem ? 'Chỉnh sửa vật phẩm' : 'Thêm vật phẩm mới'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)} aria-label="Đóng">
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">
                  Tên vật phẩm <span className="form-required">*</span>
                </label>
                <input
                  className="form-input"
                  placeholder="Golden Troll Hammer..."
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Danh mục</label>
                  <select
                    className="form-select"
                    value={form.categoryId}
                    onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                  >
                    {categories.length === 0 ? (
                      <option value="">-- Đang tải danh mục --</option>
                    ) : categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Loại vật phẩm</label>
                  <select
                    className="form-select"
                    value={form.itemType}
                    onChange={(e) => setForm((f) => ({ ...f, itemType: e.target.value }))}
                  >
                    <option value="weapon">Vũ khí (Weapon)</option>
                    <option value="skin">Trang phục (Skin)</option>
                    <option value="accessory">Phụ kiện (Accessory)</option>
                    <option value="effect">Hiệu ứng (Effect)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Giá bán</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Loại tiền tệ</label>
                  <select
                    className="form-select"
                    value={form.currencyType}
                    onChange={(e) => setForm((f) => ({ ...f, currencyType: e.target.value }))}
                  >
                    <option value="coins">🪙 Vàng (Coins)</option>
                    <option value="gems">💎 Ngọc (Gems)</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>
                Hủy
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Đang lưu...' : editItem ? 'Lưu thay đổi' : 'Tạo vật phẩm'}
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
              <h2 className="modal-title">Vô hiệu hóa bán vật phẩm</h2>
              <button className="modal-close" onClick={() => setDeleteItem(null)} aria-label="Đóng">
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
                Bạn có chắc chắn muốn vô hiệu hóa bán vật phẩm{' '}
                <strong style={{ color: 'var(--text)' }}>"{deleteItem.name}"</strong>?
              </p>
              <p style={{ color: 'var(--text-dim)', fontSize: 12.5, marginTop: 8 }}>
                Vật phẩm sẽ bị ẩn khỏi cửa hàng và người chơi không thể mua mới.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeleteItem(null)}>
                Hủy
              </button>
              <button className="btn btn-danger" onClick={() => handleDisable(deleteItem)}>
                Vô hiệu hóa ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
