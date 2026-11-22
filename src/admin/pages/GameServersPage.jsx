import { useState, useEffect, useCallback } from 'react'
import { Plus, PencilSimple, Trash, ArrowClockwise, X, MagnifyingGlass, WarningCircle, Desktop } from '@phosphor-icons/react'
import { gameServerService } from '@/services'
import { useToastContext } from '@/context/ToastContext'
import './GameServersPage.css'

function StatusBadge({ status }) {
  const cfg = {
    online:       { cls: 'badge-success', dot: 'var(--success)', label: 'Online' },
    offline:      { cls: 'badge-muted',   dot: 'var(--text-dim)', label: 'Offline' },
    maintenance:  { cls: 'badge-warning', dot: 'var(--warning)', label: 'Maintenance' },
  }[status] || { cls: 'badge-muted', dot: 'var(--text-dim)', label: status || 'Unknown' }

  return (
    <span className={`badge ${cfg.cls}`}>
      <span className="badge-dot" style={{ background: cfg.dot }} />
      {cfg.label}
    </span>
  )
}

export default function GameServersPage() {
  const toast = useToastContext()
  const [servers, setServers] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  // Filters
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [regionFilter, setRegionFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  // Modals
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [deleteItem, setDeleteItem] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Form
  const [form, setForm] = useState({
    ipAddress: '',
    port: 7000,
    region: 'asia',
    serverVersion: '1.0.0',
    status: 'online',
    maxPlayers: 8,
    currentPlayers: 0,
  })

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  const fetchServers = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await gameServerService.getGameServers({
        page,
        limit: 20,
        search: debouncedSearch,
        region: regionFilter,
        status: statusFilter,
      })

      if (res && res.data) {
        setServers(res.data)
        setTotal(res.total ?? res.data.length)
        setTotalPages(res.totalPages || 1)
      } else if (Array.isArray(res)) {
        setServers(res)
        setTotal(res.length)
        setTotalPages(1)
      } else {
        throw new Error('Invalid data format')
      }
    } catch (err) {
      console.error('Error loading game servers:', err.message)
      setServers([])
      setTotal(0)
      setErrorMsg(err.response?.data?.message || err.message || 'Cannot connect to server.')
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch, regionFilter, statusFilter])

  useEffect(() => {
    fetchServers()
  }, [fetchServers])

  function openAdd() {
    setForm({
      ipAddress: '',
      port: 7000,
      region: 'asia',
      serverVersion: '1.0.0',
      status: 'online',
      maxPlayers: 8,
      currentPlayers: 0,
    })
    setEditItem(null)
    setShowModal(true)
  }

  function openEdit(sv) {
    setForm({
      ipAddress: sv.ipAddress || sv.ip_address || '',
      port: sv.port || 7000,
      region: sv.region || 'asia',
      serverVersion: sv.serverVersion || sv.server_version || '1.0.0',
      status: sv.status || 'online',
      maxPlayers: sv.maxPlayers ?? sv.max_players ?? 8,
      currentPlayers: sv.currentPlayers ?? sv.current_players ?? 0,
    })
    setEditItem(sv)
    setShowModal(true)
  }

  async function handleSave() {
    if (!form.ipAddress.trim()) {
      toast.warning('Please enter server IP address')
      return
    }
    if (!form.port || Number(form.port) <= 0) {
      toast.warning('Please enter a valid Port')
      return
    }

    setSaving(true)
    try {
      if (editItem) {
        await gameServerService.updateGameServer(editItem.id, {
          ipAddress: form.ipAddress.trim(),
          port: Number(form.port),
          region: form.region.trim(),
          serverVersion: form.serverVersion.trim(),
          status: form.status,
          maxPlayers: Number(form.maxPlayers),
          currentPlayers: Number(form.currentPlayers),
        })
        toast.success(`Server ${form.ipAddress}:${form.port} updated successfully`)
      } else {
        await gameServerService.createGameServer({
          ipAddress: form.ipAddress.trim(),
          port: Number(form.port),
          region: form.region.trim(),
          serverVersion: form.serverVersion.trim(),
          status: form.status,
          maxPlayers: Number(form.maxPlayers),
        })
        toast.success(`Server ${form.ipAddress}:${form.port} added successfully`)
      }
      setShowModal(false)
      fetchServers()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to save server')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteItem) return
    setDeleting(true)
    try {
      await gameServerService.deleteGameServer(deleteItem.id)
      toast.success('Server deleted successfully')
      setDeleteItem(null)
      fetchServers()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete server')
    } finally {
      setDeleting(false)
    }
  }

  const onlineCount = servers.filter(s => s.status === 'online').length
  const totalPlayers = servers.reduce((a, s) => a + (s.currentPlayers ?? s.current_players ?? 0), 0)
  const maintenanceCount = servers.filter(s => s.status === 'maintenance').length
  const offlineCount = servers.filter(s => s.status === 'offline').length

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Game Servers</h1>
          <p className="page-subtitle">Manage game server cluster infrastructure and monitor player load.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-ghost btn-sm" onClick={fetchServers} disabled={loading}>
            <ArrowClockwise size={14} className={loading ? 'spin' : ''} /> Refresh
          </button>
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Add Server
          </button>
        </div>
      </div>

      {errorMsg && !loading && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          <WarningCircle size={18} weight="fill" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-label">Online Servers</span>
            <span className="stat-card-icon green" style={{ fontSize: 16 }}>🟢</span>
          </div>
          <div className="stat-card-value">{onlineCount} / {servers.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-label">Current Players</span>
            <span className="stat-card-icon purple" style={{ fontSize: 16 }}>👥</span>
          </div>
          <div className="stat-card-value">{totalPlayers.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-label">Under Maintenance</span>
            <span className="stat-card-icon amber" style={{ fontSize: 16 }}>🔧</span>
          </div>
          <div className="stat-card-value" style={{ color: 'var(--warning)' }}>{maintenanceCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-label">Offline</span>
            <span className="stat-card-icon rose" style={{ fontSize: 16 }}>🔴</span>
          </div>
          <div className="stat-card-value" style={{ color: 'var(--error)' }}>{offlineCount}</div>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="table-toolbar" style={{ marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div className="search-box" style={{ maxWidth: 300, flex: 1 }}>
          <MagnifyingGlass className="search-box-icon" size={14} />
          <input
            type="search"
            placeholder="Search by IP or Region..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 140 }}
            value={regionFilter}
            onChange={e => { setRegionFilter(e.target.value); setPage(1) }}
          >
            <option value="all">All Regions</option>
            <option value="asia">Asia</option>
            <option value="Japan">Japan</option>
            <option value="north africa">North Africa</option>
            <option value="US">US</option>
            <option value="EU">EU</option>
          </select>
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 140 }}
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
          >
            <option value="all">All statuses</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>
      </div>

      {/* Server cards grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
          <ArrowClockwise size={26} className="spin" style={{ marginBottom: 8 }} />
          <div>Loading server list...</div>
        </div>
      ) : servers.length === 0 ? (
        <div className="table-container" style={{ textAlign: 'center', padding: '50px 20px', color: 'var(--text-muted)' }}>
          <Desktop size={40} style={{ opacity: 0.4, marginBottom: 12 }} />
          <div>No matching servers found.</div>
        </div>
      ) : (
        <div className="server-cards-grid">
          {servers.map(sv => {
            const ip = sv.ipAddress || sv.ip_address || '0.0.0.0'
            const currentP = sv.currentPlayers ?? sv.current_players ?? 0
            const maxP = sv.maxPlayers ?? sv.max_players ?? 4
            const load = maxP > 0 ? currentP / maxP : 0
            const loadColor = load > 0.8 ? 'var(--error)' : load > 0.5 ? 'var(--warning)' : 'var(--success)'
            const heartbeat = sv.lastHeartbeat || sv.last_heartbeat

            return (
              <div key={sv.id} className="server-card">
                <div className="server-card-header">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="server-card-name" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ textTransform: 'uppercase', color: 'var(--secondary)' }}>{sv.region || 'GLOBAL'}</span>
                      <span className="badge" style={{ fontSize: 10.5, padding: '2px 6px' }}>v{sv.serverVersion || sv.server_version || '1.0.0'}</span>
                    </div>
                    <div className="server-card-ip">
                      {ip}:{sv.port}
                    </div>
                  </div>
                  <StatusBadge status={sv.status} />
                </div>

                <div className="server-card-body">
                  <div className="server-load-section">
                    <div className="server-load-header">
                      <span>Players: <strong style={{ color: 'var(--text)' }}>{currentP} / {maxP}</strong></span>
                      <span className="server-load-pct" style={{ color: loadColor }}>{Math.round(load * 100)}%</span>
                    </div>
                    <div style={{ height: 6, background: 'var(--surface-3)', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.min(100, load * 100)}%`, background: loadColor, borderRadius: 4, transition: 'width 0.4s ease' }} />
                    </div>
                  </div>

                  <div className="server-meta-row">
                    <span className="server-meta-key">Matches Served:</span>
                    <span className="server-meta-value" style={{ color: 'var(--text)' }}>
                      {sv.totalMatchesServed ?? 0} matches
                    </span>
                  </div>

                  <div className="server-meta-row">
                    <span className="server-meta-key">Heartbeat:</span>
                    <span className="server-meta-value" style={{ color: 'var(--text-muted)', fontSize: 11.5 }}>
                      {heartbeat ? new Date(heartbeat).toLocaleString('en-US') : '—'}
                    </span>
                  </div>

                  <div className="server-card-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => openEdit(sv)} aria-label={`Edit ${ip}`}>
                      <PencilSimple size={13} /> Edit
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => setDeleteItem(sv)} aria-label={`Delete ${ip}`}>
                      <Trash size={13} /> Delete
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => !saving && setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Server' : 'Add Game Server'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)} aria-label="Close" disabled={saving}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">IP Address <span className="form-required">*</span></label>
                  <input
                    className="form-input"
                    placeholder="e.g. 192.168.1.100"
                    value={form.ipAddress}
                    onChange={e => setForm(f => ({ ...f, ipAddress: e.target.value }))}
                    style={{ fontFamily: 'var(--mono)' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Port <span className="form-required">*</span></label>
                  <input
                    className="form-input"
                    type="number"
                    placeholder="7777"
                    value={form.port}
                    onChange={e => setForm(f => ({ ...f, port: e.target.value }))}
                    style={{ fontFamily: 'var(--mono)' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Region <span className="form-required">*</span></label>
                  <input
                    className="form-input"
                    placeholder="e.g. asia, Japan, north africa..."
                    value={form.region}
                    onChange={e => setForm(f => ({ ...f, region: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Server Version</label>
                  <input
                    className="form-input"
                    placeholder="1.0.0"
                    value={form.serverVersion}
                    onChange={e => setForm(f => ({ ...f, serverVersion: e.target.value }))}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: editItem ? '1fr 1fr 1fr' : '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Max Players</label>
                  <input
                    className="form-input"
                    type="number"
                    value={form.maxPlayers}
                    onChange={e => setForm(f => ({ ...f, maxPlayers: e.target.value }))}
                  />
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Current Players</label>
                    <input
                      className="form-input"
                      type="number"
                      value={form.currentPlayers}
                      onChange={e => setForm(f => ({ ...f, currentPlayers: e.target.value }))}
                    />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                  >
                    <option value="online">Online</option>
                    <option value="offline">Offline</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)} disabled={saving}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : editItem ? 'Save Changes' : 'Add Server'}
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
              <h2 className="modal-title">Confirm Delete Server</h2>
              <button className="modal-close" onClick={() => setDeleteItem(null)} aria-label="Close" disabled={deleting}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.5 }}>
                Are you sure you want to permanently delete server <strong style={{ color: 'var(--text)' }}>{deleteItem.ipAddress || deleteItem.ip_address}:{deleteItem.port}</strong> ({deleteItem.region})? This action cannot be undone.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeleteItem(null)} disabled={deleting}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
