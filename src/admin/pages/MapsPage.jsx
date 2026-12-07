import { useState, useEffect, useCallback } from 'react'
import { Plus, PencilSimple, Trash, MagnifyingGlass, X, ArrowClockwise, WarningCircle } from '@phosphor-icons/react'
import { mapService } from '@/services'
import { useToastContext } from '@/context/ToastContext'
import { getFriendlyErrorMessage } from '@/utils/helpers'
import './MapsPage.css'


const THEME_COLORS = {
  fire:   { bg: 'rgba(239,68,68,0.12)',   color: 'var(--error)',   emoji: '🔥' },
  nature: { bg: 'rgba(34,197,94,0.12)',   color: 'var(--success)', emoji: '🌿' },
  ice:    { bg: 'rgba(56,189,248,0.12)',  color: 'var(--info)',    emoji: '❄️' },
  water:  { bg: 'rgba(56,189,248,0.12)',  color: 'var(--info)',    emoji: '🌊' },
}

export default function MapsPage() {
  const toast = useToastContext()
  const [maps, setMaps] = useState([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [form, setForm] = useState({ code: '', name: '', description: '', maxPlayers: 4, isActive: true, theme: 'ice' })
  const [saving, setSaving] = useState(false)

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  const fetchMaps = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await mapService.getMaps({
        page: 1,
        limit: 50,
        search: debouncedSearch,
        isActive: activeFilter === 'all' ? undefined : activeFilter === 'active',
      })

      if (res && res.data) {
        setMaps(res.data)
      } else {
        throw new Error('Invalid data format')
      }
    } catch (err) {
      console.error('Error loading maps:', err.message)
      setMaps([])
      setErrorMsg(getFriendlyErrorMessage(err, 'Unable to load maps. Please try again.'))
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, activeFilter])

  useEffect(() => {
    fetchMaps()
  }, [fetchMaps])

  function openAdd() {
    setForm({ code: `MAP_ARENA_${String(Date.now()).slice(-2)}`, name: '', description: '', maxPlayers: 4, isActive: true, theme: 'ice' })
    setEditItem(null)
    setShowModal(true)
  }

  function openEdit(m) {
    setForm({
      code: m.code || '',
      name: m.name || '',
      description: m.description || '',
      maxPlayers: m.maxPlayers || m.max_players || 4,
      isActive: m.isActive !== undefined ? m.isActive : m.is_active,
      theme: m.theme || 'ice',
    })
    setEditItem(m)
    setShowModal(true)
  }

  async function handleSave() {
    if (!form.name.trim() || !form.code.trim()) {
      toast.warning('Please enter map name and code')
      return
    }

    setSaving(true)
    try {
      if (editItem) {
        await mapService.updateMap(editItem.id, {
          code: form.code,
          name: form.name,
          description: form.description,
          maxPlayers: Number(form.maxPlayers),
          isActive: form.isActive,
        })
        toast.success(`Map "${form.name}" updated successfully`)
      } else {
        await mapService.createMap({
          code: form.code,
          name: form.name,
          description: form.description,
          maxPlayers: Number(form.maxPlayers),
          isActive: form.isActive,
        })
        toast.success(`Map "${form.name}" added successfully`)
      }
      setShowModal(false)
      fetchMaps()
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to save map.'))
    } finally {
      setSaving(false)
    }
  }

  const getTheme = (code = '', name = '') => {
    const text = (code + name).toLowerCase()
    if (text.includes('băng') || text.includes('ice')) return 'ice'
    if (text.includes('lửa') || text.includes('dung nham') || text.includes('fire')) return 'fire'
    if (text.includes('dương') || text.includes('nước') || text.includes('water')) return 'water'
    return 'nature'
  }

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Game Maps</h1>
          <p className="page-subtitle">Manage arenas, player configurations, and map availability.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={fetchMaps} disabled={loading} title="Refresh">
            <ArrowClockwise size={16} className={loading ? 'spin' : ''} /> Refresh
          </button>
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Add Map
          </button>
        </div>
      </div>

      {errorMsg && !loading && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          <WarningCircle size={18} weight="fill" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 20 }}>
        <div className="search-box" style={{ maxWidth: 300, flex: 1 }}>
          <MagnifyingGlass className="search-box-icon" size={14} />
          <input
            type="search"
            placeholder="Search map name or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search maps"
          />
        </div>

        <div className="tabs">
          {[
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Active' },
            { id: 'inactive', label: 'Inactive' },
          ].map((tab) => (
            <button
              key={tab.id}
              className={`tab-btn ${activeFilter === tab.id ? 'active' : ''}`}
              onClick={() => setActiveFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Maps Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
          <ArrowClockwise size={24} className="spin" style={{ marginBottom: 8 }} />
          <div>Loading map list...</div>
        </div>
      ) : (
        <div className="maps-grid">
          {maps.map((map) => {
            const themeKey = getTheme(map.code, map.name)
            const theme = THEME_COLORS[themeKey] || THEME_COLORS.ice
            const isActive = map.isActive !== undefined ? map.isActive : map.is_active

            return (
              <div key={map.id} className="map-card">
                <div
                  className="map-card-thumb"
                  style={{
                    background: `linear-gradient(135deg, hsl(${Math.abs((map.id || 1) * 67) % 360},60%,20%), hsl(${Math.abs((map.id || 1) * 67 + 60) % 360},70%,35%))`,
                  }}
                >
                  <span className="map-card-thumb-emoji">{theme.emoji}</span>
                  <span
                    className={`badge ${isActive ? 'badge-success' : 'badge-muted'}`}
                    style={{
                      position: 'absolute',
                      top: 10,
                      right: 10,
                    }}
                  >
                    <span className="badge-dot" style={{ background: isActive ? 'var(--success)' : 'var(--text-dim)' }} />
                    {isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="map-card-body">
                  <div className="map-card-header">
                    <div>
                      <div className="map-card-name">{map.name}</div>
                      <div className="map-card-slug">{map.code || `ID #${map.id}`}</div>
                    </div>
                  </div>

                  <p className="map-card-desc">{map.description || 'No description available for this map.'}</p>

                  <div className="map-card-meta">
                    <span className="map-meta-item">
                      👥 Max {map.maxPlayers || map.max_players || 4} players
                    </span>
                    <span className="map-meta-item">
                      🎮 Played: {map.totalMatchesPlayed ?? 0} matches
                    </span>
                  </div>

                  <div className="map-card-footer">
                    <span className="map-card-date">
                      {map.createdAt ? new Date(map.createdAt).toLocaleDateString('en-US') : '—'}
                    </span>
                    <div className="map-card-actions">
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => openEdit(map)}
                        aria-label={`Edit ${map.name}`}
                        title="Edit"
                      >
                        <PencilSimple size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? `Edit Map: ${editItem.name}` : 'Add New Map'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">
                  Map Name <span className="form-required">*</span>
                </label>
                <input
                  className="form-input"
                  placeholder="Frozen Arena..."
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">
                    Map Code <span className="form-required">*</span>
                  </label>
                  <input
                    className="form-input"
                    placeholder="MAP_ARENA_01"
                    value={form.code}
                    onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                    style={{ fontFamily: 'var(--mono)' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Players</label>
                  <input
                    type="number"
                    className="form-input"
                    min={2}
                    max={20}
                    value={form.maxPlayers}
                    onChange={(e) => setForm((f) => ({ ...f, maxPlayers: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Map Description</label>
                <textarea
                  className="form-textarea"
                  placeholder="Describe setting, terrain, and traps in this map..."
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  style={{ minHeight: 80 }}
                />
              </div>

              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                  />
                  <span style={{ fontSize: 13.5, fontWeight: 500 }}>Activate this map for players</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : editItem ? 'Save Changes' : 'Create Map'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
