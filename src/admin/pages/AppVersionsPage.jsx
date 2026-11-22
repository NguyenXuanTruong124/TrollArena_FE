import { useState, useEffect, useCallback } from 'react'
import { Plus, PencilSimple, Trash, X, ArrowClockwise, WarningCircle, LinkSimple, CheckCircle, DeviceMobile } from '@phosphor-icons/react'
import { appVersionService } from '@/services'
import { useToastContext } from '@/context/ToastContext'
import './AppVersionsPage.css'

const PLATFORMS = [
  { value: 'all', label: 'All Platforms', icon: '🌐' },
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
        throw new Error('Invalid data format')
      }
    } catch (err) {
      console.error('Error loading app versions:', err.message)
      setVersions([])
      setTotal(0)
      setErrorMsg(err.response?.data?.message || err.message || 'Cannot connect to server.')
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
      toast.warning('Please enter Version Code')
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
        toast.success(`Version v${form.versionCode} updated successfully`)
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
        toast.success(`Version v${form.versionCode} created successfully`)
      }
      setShowModal(false)
      fetchVersions()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to save version')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteItem) return
    setDeleting(true)
    try {
      const res = await appVersionService.deleteAppVersion(deleteItem.id)
      toast.success(res?.message || 'Version deleted successfully')
      setDeleteItem(null)
      fetchVersions()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete version')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">App Versions</h1>
          <p className="page-subtitle">Manage releases, update download links, and release notes.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-ghost btn-sm" onClick={fetchVersions} disabled={loading}>
            <ArrowClockwise size={14} className={loading ? 'spin' : ''} /> Refresh
          </button>
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> New Version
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
            <span className="table-title">Version List</span>
            <span className="table-count">{total}</span>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginLeft: 'auto' }}>
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 130 }}
              value={componentFilter}
              onChange={e => { setComponentFilter(e.target.value); setPage(1) }}
            >
              <option value="all">All Components</option>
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
              <option value="all">All Platforms</option>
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
              <option value="all">All statuses</option>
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
                <th>Version</th>
                <th>Component</th>
                <th>Platform</th>
                <th>Update Type</th>
                <th>Download Link</th>
                <th>Release Notes</th>
                <th>Created At</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    <ArrowClockwise size={22} className="spin" style={{ marginBottom: 6 }} />
                    <div>Loading app versions...</div>
                  </td>
                </tr>
              ) : versions.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    <DeviceMobile size={36} style={{ opacity: 0.4, marginBottom: 8 }} />
                    <div>No app versions found.</div>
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
                            ⚠️ Mandatory
                          </span>
                        ) : (
                          <span className="badge badge-muted" style={{ fontSize: 11 }}>
                            Optional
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
                            <LinkSimple size={13} /> Download link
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
                        {createdAt ? new Date(createdAt).toLocaleDateString('en-US') : '—'}
                      </td>
                      <td>
                        <StatusBadge status={v.status} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="version-actions" style={{ justifyContent: 'flex-end' }}>
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => openEdit(v)}
                            aria-label={`Edit v${vCode}`}
                            title="Edit version"
                          >
                            <PencilSimple size={14} />
                          </button>
                          <button
                            className="btn btn-danger btn-icon btn-sm"
                            onClick={() => setDeleteItem(v)}
                            aria-label={`Delete v${vCode}`}
                            title="Delete version"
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
              Page {page} of {totalPages} ({total} versions)
            </span>
            <div className="pagination-controls">
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                Previous
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                Next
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
              <h2 className="modal-title">{editItem ? `Edit Version v${form.versionCode}` : 'Create New Version'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)} aria-label="Close" disabled={saving}>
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
                    placeholder="e.g. 1.0.1"
                    value={form.versionCode}
                    onChange={e => setForm(f => ({ ...f, versionCode: e.target.value }))}
                    style={{ fontFamily: 'var(--mono)' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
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
                <label className="form-label">Download URL</label>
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
                    Mandatory Update (isMandatoryUpdate)
                  </span>
                </label>
                <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginTop: 2, paddingLeft: 24 }}>
                  If enabled, players must update to this version to continue playing.
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Release Notes</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  placeholder="e.g. Added Ancient Arena map, fixed connection issues..."
                  value={form.releaseNotes}
                  onChange={e => setForm(f => ({ ...f, releaseNotes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)} disabled={saving}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : editItem ? 'Save Changes' : 'Create Version'}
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
              <h2 className="modal-title">Confirm Delete Version</h2>
              <button className="modal-close" onClick={() => setDeleteItem(null)} aria-label="Close" disabled={deleting}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.5 }}>
                Are you sure you want to delete version <strong style={{ color: 'var(--text)' }}>v{deleteItem.versionCode || deleteItem.version_code}</strong> ({deleteItem.component} - {deleteItem.platform})? This action cannot be undone.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeleteItem(null)} disabled={deleting}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Delete Version'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
