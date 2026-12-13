import { useCallback, useEffect, useRef, useState } from 'react'
import manager, { ServerManagerApiError } from '@/services/serverManagerService'
import { getFriendlyErrorMessage } from '@/utils/helpers'
import './ServerControlPage.css'

const names = { OVERVIEW: 'Overview', GAME: 'GameServer', CLIENT: 'Game Client', BE: 'Backend', FE: 'Frontend', ENV: '.env Settings' }
const running = (job) => ['Queued', 'Running'].includes(job?.status)
const short = (value) => value?.slice(0, 12) || '—'
const errorText = (error) => error instanceof ServerManagerApiError ? error.message : getFriendlyErrorMessage(error, 'Unable to connect to the server manager. Please try again.')

export default function ServerControlPage() {
  const [tab, setTab] = useState('OVERVIEW')
  const [overview, setOverview] = useState(null)
  const [error, setError] = useState('')
  const [connectionError, setConnectionError] = useState('')
  const [jobConnectionError, setJobConnectionError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [job, setJob] = useState(null)
  const [jobId, setJobId] = useState(null)
  const [branches, setBranches] = useState({})
  const [selected, setSelected] = useState({ GAME: 'develop', CLIENT: 'develop', BE: 'develop', FE: 'develop' })
  const [duration, setDuration] = useState(720)
  const [backendUrl, setBackendUrl] = useState('')
  const [serverToken, setServerToken] = useState('')
  const [backendDirty, setBackendDirty] = useState(false)
  const [envApp, setEnvApp] = useState('BE')
  const [envText, setEnvText] = useState('')
  const [showEnv, setShowEnv] = useState(false)
  const [envDirty, setEnvDirty] = useState(false)
  const [envLoading, setEnvLoading] = useState(false)
  const [downloadId, setDownloadId] = useState(null)
  const alive = useRef(true)
  const overviewRequest = useRef(null)
  const envRequest = useRef(null)
  const fileInput = useRef(null)
  const terminalHandled = useRef(null)
  const envSaveJob = useRef(null)
  const busy = submitting || running(job) || Boolean(overview?.active)
  useEffect(() => {
    if (!backendDirty && overview?.gameBackend) setBackendUrl(overview.gameBackend.backendUrl || overview.gameBackend.activeBackendUrl || '')
  }, [overview?.gameBackend, backendDirty])

  const refresh = useCallback(async () => {
    if (!alive.current) return
    if (overviewRequest.current && !overviewRequest.current.signal.aborted) return
    const controller = new AbortController()
    overviewRequest.current = controller
    try {
      const value = await manager.overview(controller.signal)
      if (!alive.current || controller.signal.aborted) return
      setOverview(value)
      setConnectionError('')
      if (value.active) setJobId(value.active)
    } catch (err) {
      if (!alive.current || controller.signal.aborted) return
      setOverview(null)
      setConnectionError(errorText(err))
    } finally {
      if (overviewRequest.current === controller) overviewRequest.current = null
    }
  }, [])

  useEffect(() => {
    alive.current = true
    queueMicrotask(refresh)
    const timer = setInterval(refresh, 5000)
    return () => {
      alive.current = false
      clearInterval(timer)
      overviewRequest.current?.abort()
      envRequest.current?.abort()
    }
  }, [refresh])

  useEffect(() => {
    if (!jobId) return
    setJobConnectionError('')
    setNotice('')
    const controller = new AbortController()
    let timer
    async function poll() {
      try {
        const value = await manager.job(jobId, controller.signal)
        if (controller.signal.aborted) return
        setJobConnectionError('')
        setJob(value)
        if (running(value)) timer = setTimeout(poll, 1500)
        else if (terminalHandled.current !== value.id) {
          terminalHandled.current = value.id
          if (value.status === 'Completed' && value.result?.Branches) {
            const items = value.result.Branches
            setBranches((old) => ({ ...old, [value.target]: items }))
            setSelected((old) => ({ ...old, [value.target]: items.includes(old[value.target]) ? old[value.target] : items[0] || '' }))
          }
          if (value.id === envSaveJob.current && value.status === 'Completed') {
            setEnvDirty(false)
            envSaveJob.current = null
          }
          if (value.action === 'SaveBackendConfig' && value.status === 'Completed') {
            setBackendDirty(false); setServerToken('')
          }
          setNotice(value.status === 'Completed' ? 'Task completed.' : '')
          if (value.status === 'Failed') setError(value.message || 'Task failed. See the log below.')
          refresh()
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          const status = err.response?.status
          if (status >= 400 && status < 500 && ![408, 429].includes(status)) {
            setJobConnectionError('')
            setError(errorText(err))
            return
          }
          setJobConnectionError('Reconnecting to task status. Updates will resume automatically.')
          timer = setTimeout(poll, 5000)
        }
      }
    }
    poll()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [jobId, refresh])

  async function submit(body, confirmation) {
    if (busy || (confirmation && !window.confirm(confirmation))) return
    setSubmitting(true); setError(''); setNotice('')
    try {
      const value = await manager.submit(body)
      if (!alive.current) return
      setJob({ id: value.id, target: body.target, action: body.action, status: 'Queued', message: 'Preparing…' })
      setJobId(value.id)
      setOverview((old) => old ? { ...old, active: value.id } : old)
      if (body.action === 'SaveEnv') envSaveJob.current = value.id
    } catch (err) { if (alive.current) setError(errorText(err)) }
    finally { if (alive.current) setSubmitting(false) }
  }

  async function closeRoom(id) {
    if (busy || !window.confirm('Close room ' + id + '? Players in this room will be disconnected.')) return
    setSubmitting(true)
    try { await manager.closeRoom(id); if (alive.current) { setNotice('Requested closure of room ' + id); await refresh() } }
    catch (err) { if (alive.current) setError(errorText(err)) }
    finally { if (alive.current) setSubmitting(false) }
  }

  function changeEnvApp(app) {
    if (envDirty && !window.confirm('Discard unsaved configuration changes?')) return
    envRequest.current?.abort()
    setEnvApp(app); setEnvText(''); setShowEnv(false); setEnvDirty(false); setEnvLoading(false)
  }
  async function loadEnvironment() {
    if (envDirty && !window.confirm('Reload and discard unsaved changes?')) return
    envRequest.current?.abort()
    const controller = new AbortController()
    envRequest.current = controller
    setEnvLoading(true); setError('')
    try {
      const value = await manager.environment(envApp, controller.signal)
      if (!controller.signal.aborted && alive.current) { setEnvText(value.text); setEnvDirty(false); setShowEnv(false) }
    } catch (err) { if (!controller.signal.aborted && alive.current) setError(errorText(err)) }
    finally { if (!controller.signal.aborted && alive.current) setEnvLoading(false) }
  }
  async function importEnvironment(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.size > 64000) { setError('Configuration files must be 64 KB or smaller.'); return }
    envRequest.current?.abort()
    const controller = new AbortController()
    envRequest.current = controller
    setEnvLoading(false)
    try {
      const text = await file.text()
      if (!controller.signal.aborted && alive.current) {
        setEnvText(text); setEnvDirty(true); setShowEnv(false); setEnvLoading(false)
      }
    } catch { if (!controller.signal.aborted && alive.current) setError('Unable to read the configuration file.') }
  }
  async function download(build) {
    setDownloadId(build.id); setError('')
    try {
      const blob = await manager.download(build.id)
      if (!alive.current) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url; link.download = 'TrollArena-' + build.id + '-Windows.zip'
      document.body.append(link); link.click(); link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      if (alive.current) setError(err.response?.data instanceof Blob ? 'Unable to download the build. Check your access or try again.' : errorText(err))
    } finally { if (alive.current) setDownloadId(null) }
  }

  function branchControls(target) {
    const options = [...new Set([selected[target], ...(branches[target] || [])].filter(Boolean))]
    return <div className="sc-actions">
      <label>Git branch<select value={selected[target]} onChange={(e) => setSelected({ ...selected, [target]: e.target.value })} disabled={busy}>
        {options.map((branch) => <option key={branch}>{branch}</option>)}
      </select></label>
      <button className="btn btn-ghost" disabled={busy || !overview} onClick={() => submit({ target, action: 'Branches' })}>Load branches</button>
    </div>
  }

  return <section className="server-control">
    <header className="page-header">
      <div><h1 className="page-title">Server Control</h1><p className="page-subtitle">Build and deploy on the VM · live server status</p></div>
      <button className="btn btn-ghost" onClick={refresh}>Refresh</button>
    </header>
    {overview?.managementConnection?.mode === 'remote' && <p className="sc-notice" role="status">
      Your backend is connected to the VM at {overview.managementConnection.target}. Build and deploy actions run on that VM.
    </p>}
    <nav className="sc-tabs" aria-label="Server management">
      {Object.entries(names).map(([key, name]) => <button key={key} aria-current={tab === key ? 'page' : undefined} onClick={() => setTab(key)}>{name}</button>)}
    </nav>
    {(error || connectionError) && <div className="alert alert-error" role="alert">{error || connectionError}</div>}
    {jobConnectionError && <div className="alert alert-warning" role="status">{jobConnectionError}</div>}
    {notice && <p className="sc-notice" role="status">{notice}</p>}
    {busy && <p className="sc-notice" role="status">The VM is processing a task. You can leave this page; the task will keep running on the server.</p>}
    {!overview && !connectionError && <p role="status">Loading VM status…</p>}

    {tab === 'OVERVIEW' && overview && <>
      <div className="sc-stats">
        <article><span>Backend</span><strong>{overview.backend ? 'Online' : 'Disconnected'}</strong><small>{short(overview.apps?.BE?.current?.commit)}</small></article>
        <article><span>Deployed GameServer</span><strong>{short(overview.game?.commit)}</strong><small>{overview.game?.branch || '—'} · {overview.game?.duration || '—'} seconds/match</small></article>
        <article><span>Relay</span><strong>{overview.relay?.relay || 'Disconnected'}</strong><small>{overview.relay?.rooms ?? '—'} rooms · {overview.relay?.connections ?? '—'} connections</small></article>
      </div>
      <div className="sc-panel"><h2>Active rooms</h2>
        {overview.rooms === null ? <p>Unable to load rooms.</p> : <div className="sc-table"><table><thead><tr><th>Room</th><th>Internal port</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{(overview.rooms || []).map((room) => <tr key={room.roomId}><td>{room.roomId}</td><td>{room.port}</td><td>{room.status || '—'}</td><td><button className="btn btn-danger btn-sm" disabled={busy} onClick={() => closeRoom(room.roomId)}>Close room</button></td></tr>)}</tbody></table>
          {!overview.rooms?.length && <p>No active rooms.</p>}</div>}
      </div>
    </>}

    {['GAME', 'CLIENT'].includes(tab) && <div className="sc-panel">
      <h2>{names[tab]}</h2>{branchControls(tab)}
      <div className="sc-actions">
        {tab === 'GAME' && <label>Match duration (seconds)<input type="number" min="30" max="7200" step="1" value={duration} disabled={busy} onChange={(e) => setDuration(Number(e.target.value))} /></label>}
        <button className="btn btn-primary" disabled={busy || !overview || !selected[tab] || (tab === 'GAME' && (!Number.isInteger(duration) || duration < 30 || duration > 7200))}
          onClick={() => submit({ target: tab, action: 'Build', branch: selected[tab], ...(tab === 'GAME' ? { duration } : {}) })}>
          {tab === 'GAME' ? 'Build GameServer' : 'Build game Windows Release'}
        </button>
        {tab === 'GAME' && <>
          <button className="btn btn-ghost" disabled={busy || !overview} onClick={() => submit({ target: 'GAME', action: 'Backup' })}>Back up server</button>
          <button className="btn btn-ghost" disabled={busy || !overview} onClick={() => submit({ target: 'GAME', action: 'Probe' })}>Verify current version</button>
        </>}
      </div>
      <p className="sc-help">{tab === 'GAME' ? 'After building, select Deploy in the version list. Wait for all rooms to close before updating the server.' : 'Release builds and ZIP files are stored on the VM. Use Download ZIP to get the complete game.'}</p>
    </div>}

    {tab === 'GAME' && <div className="sc-panel"><h2>GameServer Backend Connection</h2>
      <form onSubmit={(e) => { e.preventDefault(); submit({ target: 'GAME', action: 'SaveBackendConfig', backendUrl, serverToken }, 'Save configuration and restart the Backend? All rooms must be closed first.') }}>
        <div className="sc-actions">
          <label>Backend URL<input type="url" value={backendUrl} placeholder="http://127.0.0.1:3000" required disabled={busy} onChange={(e) => { setBackendUrl(e.target.value); setBackendDirty(true) }} /></label>
          <label>Server Token<input type="password" value={serverToken} autoComplete="new-password" maxLength={512} placeholder={overview?.gameBackend?.tokenConfigured ? 'Token configured · leave blank to keep it' : 'Enter Server Token'} disabled={busy} onChange={(e) => { setServerToken(e.target.value); setBackendDirty(true) }} /></label>
          <button className="btn btn-primary" disabled={busy || !overview?.gameBackend || Boolean(overview?.rooms?.length) || Boolean(overview?.relay?.connections)}>Save and apply</button>
        </div>
      </form>
      <p className="sc-help">Current: {overview?.gameBackend?.activeBackendUrl || 'Not loaded'}{overview?.gameBackend?.pending ? ' · Configuration changes pending' : ''}. Applying changes restarts BE. New rooms receive the URL and token through ServerBootstrap. No Unity rebuild is required.</p>
    </div>}

    {tab === 'GAME' && <div className="sc-panel"><h2>Versions and backups on the VM</h2><div className="sc-table">
      <table><thead><tr><th>Version</th><th>Branch / commit</th><th>Match duration</th><th>Actions</th></tr></thead><tbody>
        {(overview?.versions || []).map((version) => <tr key={version.kind + version.id}>
          <td>{version.id}<small>{version.kind === 'backup' ? 'Backup' : 'Build'}</small></td><td>{version.branch}<small>{short(version.commit)}</small></td><td>{version.duration ?? '—'} seconds</td>
          <td><button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => submit({ target: 'GAME', action: version.kind === 'backup' ? 'Rollback' : 'Deploy', version: version.id }, 'Apply version ' + version.id + '? The current server will be backed up.')}>{version.kind === 'backup' ? 'Restore' : 'Deploy this build'}</button></td>
        </tr>)}
      </tbody></table>{!overview?.versions?.length && <p>No versions available.</p>}
    </div></div>}

    {tab === 'CLIENT' && <div className="sc-panel"><h2>Game builds on the VM</h2><div className="sc-table">
      <table><thead><tr><th>Version</th><th>Branch / commit</th><th>ZIP size</th><th>Download game</th></tr></thead><tbody>
        {(overview?.clientBuilds || []).map((build) => <tr key={build.id}><td>{build.id}<small>{build.development === false ? 'Release' : 'Development'}</small></td><td>{build.branch}<small>{short(build.commit)}</small></td><td>{Math.round(build.bytes / 1024 / 1024)} MB</td><td><button className="btn btn-ghost btn-sm" disabled={Boolean(downloadId) || build.development !== false} onClick={() => download(build)}>{downloadId === build.id ? 'Downloading…' : 'Download Windows ZIP'}</button></td></tr>)}
      </tbody></table>{!overview?.clientBuilds?.length && <p>No client builds available.</p>}
    </div></div>}

    {['BE', 'FE'].includes(tab) && <div className="sc-panel">
      <h2>{names[tab]}</h2><p>Current: {overview?.apps?.[tab]?.current?.branch || '—'} · {short(overview?.apps?.[tab]?.current?.commit)}</p>
      {branchControls(tab)}<div className="sc-actions">
        <button className="btn btn-primary" disabled={busy || !overview || !selected[tab]} onClick={() => submit({ target: tab, action: 'Deploy', branch: selected[tab] }, 'Update ' + names[tab] + ' from branch ' + selected[tab] + '?')}>Update selected branch</button>
        <button className="btn btn-ghost" disabled={busy || !overview?.apps?.[tab]?.previous} onClick={() => submit({ target: tab, action: 'Rollback' }, 'Restore the previous code and configuration for ' + names[tab] + '?')}>Restore previous version</button>
        <button className="btn btn-ghost" disabled={busy || !overview} onClick={() => submit({ target: tab, action: 'Status' })}>Check local + public</button>
      </div><p className="sc-help">The VM fetches code, installs packages, builds and verifies the candidate before activation. If activation fails, the previous version is restored.</p>
    </div>}

    {tab === 'ENV' && <div className="sc-panel">
      <h2>Environment Configuration</h2><div className="sc-actions">
        <label>Application<select value={envApp} disabled={busy || envLoading} onChange={(e) => changeEnvApp(e.target.value)}><option>BE</option><option>FE</option></select></label>
        <button className="btn btn-ghost" disabled={busy || envLoading || !overview} onClick={loadEnvironment}>{envLoading ? 'Loading…' : 'Load saved configuration'}</button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => fileInput.current?.click()}>Import .env file</button>
        <input ref={fileInput} type="file" accept=".env,.txt,text/plain" hidden onChange={importEnvironment} />
        <button className="btn btn-ghost" disabled={!envText} onClick={() => setShowEnv(!showEnv)}>{showEnv ? 'Hide values' : 'Show to edit'}</button>
        <button className="btn btn-primary" disabled={busy || envLoading || !envText.trim() || !envDirty} onClick={() => submit({ target: envApp, action: 'SaveEnv', env: envText }, 'Save configuration for ' + envApp + ' for the next deployment?')}>Save on VM</button>
      </div>
      <textarea className="sc-env" aria-label={'Configuration for ' + envApp} autoComplete="off" spellCheck="false" readOnly={!showEnv || busy || envLoading} value={showEnv ? envText : envText ? '•••••• Configuration values are hidden ••••••' : ''} onChange={(e) => { setEnvText(e.target.value); setEnvDirty(true) }} placeholder="Load saved configuration or import an .env file." />
      <p className="sc-help">After saving, deploy from the Backend/Frontend tab to apply changes. Configuration is stored only on the VM. FE VITE_* values are bundled into browser code; use them only for public settings.</p>
    </div>}

    {job && <div className="sc-panel"><h2>Task Log · {names[job.target] || job.target}</h2>
      <p role="status">{job.status} · {job.message}</p><small>Task ID: {job.id}</small>
      <pre className="sc-log" aria-label="Task Log">{job.log || 'Waiting for logs…'}{job.result ? '\n' + JSON.stringify(job.result, null, 2) : ''}</pre>
    </div>}
  </section>
}
