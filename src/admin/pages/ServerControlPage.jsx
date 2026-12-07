import { useCallback, useEffect, useRef, useState } from 'react'
import manager from '@/services/serverManagerService'
import { getFriendlyErrorMessage } from '@/utils/helpers'
import './ServerControlPage.css'

const names = { OVERVIEW: 'Tổng quan', GAME: 'GameServer', CLIENT: 'Game Client', BE: 'Backend', FE: 'Frontend', ENV: 'Cấu hình .env' }
const running = (job) => ['Queued', 'Running'].includes(job?.status)
const short = (value) => value?.slice(0, 12) || '—'
const errorText = (error) => getFriendlyErrorMessage(error, 'Unable to connect to the server manager. Please try again.')

export default function ServerControlPage() {
  const [tab, setTab] = useState('OVERVIEW')
  const [overview, setOverview] = useState(null)
  const [error, setError] = useState('')
  const [connectionError, setConnectionError] = useState('')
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
    const controller = new AbortController()
    let timer
    async function poll() {
      try {
        const value = await manager.job(jobId, controller.signal)
        if (controller.signal.aborted) return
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
          setNotice(value.status === 'Completed' ? 'Tác vụ đã hoàn tất.' : '')
          if (value.status === 'Failed') setError(value.message || 'Tác vụ thất bại. Xem log bên dưới.')
          refresh()
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(errorText(err))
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
      setJob({ id: value.id, target: body.target, action: body.action, status: 'Queued', message: 'Đang chuẩn bị…' })
      setJobId(value.id)
      setOverview((old) => old ? { ...old, active: value.id } : old)
      if (body.action === 'SaveEnv') envSaveJob.current = value.id
    } catch (err) { if (alive.current) setError(errorText(err)) }
    finally { if (alive.current) setSubmitting(false) }
  }

  async function closeRoom(id) {
    if (busy || !window.confirm('Đóng phòng ' + id + '? Người chơi trong phòng sẽ bị ngắt kết nối.')) return
    setSubmitting(true)
    try { await manager.closeRoom(id); if (alive.current) { setNotice('Đã yêu cầu đóng phòng ' + id); await refresh() } }
    catch (err) { if (alive.current) setError(errorText(err)) }
    finally { if (alive.current) setSubmitting(false) }
  }

  function changeEnvApp(app) {
    if (envDirty && !window.confirm('Bỏ nội dung cấu hình chưa lưu?')) return
    envRequest.current?.abort()
    setEnvApp(app); setEnvText(''); setShowEnv(false); setEnvDirty(false); setEnvLoading(false)
  }
  async function loadEnvironment() {
    if (envDirty && !window.confirm('Nạp lại và bỏ nội dung chưa lưu?')) return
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
    if (file.size > 64000) { setError('File cấu hình tối đa 64 KB.'); return }
    // Cancel outstanding server loads so a response cannot overwrite the imported file.
    envRequest.current?.abort()
    const controller = new AbortController()
    envRequest.current = controller
    setEnvLoading(false)
    try {
      const text = await file.text()
      if (!controller.signal.aborted && alive.current) {
        setEnvText(text); setEnvDirty(true); setShowEnv(false); setEnvLoading(false)
      }
    } catch { if (!controller.signal.aborted && alive.current) setError('Không đọc được file cấu hình.') }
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
      if (alive.current) setError(err.response?.data instanceof Blob ? 'Không tải được bản build. Kiểm tra quyền truy cập hoặc thử lại.' : errorText(err))
    } finally { if (alive.current) setDownloadId(null) }
  }

  function branchControls(target) {
    const options = [...new Set([selected[target], ...(branches[target] || [])].filter(Boolean))]
    return <div className="sc-actions">
      <label>Nhánh Git<select value={selected[target]} onChange={(e) => setSelected({ ...selected, [target]: e.target.value })} disabled={busy}>
        {options.map((branch) => <option key={branch}>{branch}</option>)}
      </select></label>
      <button className="btn btn-ghost" disabled={busy || !overview} onClick={() => submit({ target, action: 'Branches' })}>Tải danh sách nhánh</button>
    </div>
  }

  return <section className="server-control">
    <header className="page-header">
      <div><h1 className="page-title">Điều khiển server</h1><p className="page-subtitle">Build và triển khai trên VM · trạng thái lấy trực tiếp từ máy chủ</p></div>
      <button className="btn btn-ghost" onClick={refresh}>Làm mới</button>
    </header>
    <nav className="sc-tabs" aria-label="Chức năng quản lý server">
      {Object.entries(names).map(([key, name]) => <button key={key} aria-current={tab === key ? 'page' : undefined} onClick={() => setTab(key)}>{name}</button>)}
    </nav>
    {(error || connectionError) && <div className="alert alert-error" role="alert">{error || connectionError}</div>}
    {notice && <p className="sc-notice" role="status">{notice}</p>}
    {busy && <p className="sc-notice" role="status">VM đang xử lý tác vụ. Bạn có thể rời trang; tác vụ tiếp tục chạy trên máy chủ.</p>}
    {!overview && !connectionError && <p role="status">Đang tải trạng thái VM…</p>}

    {tab === 'OVERVIEW' && overview && <>
      <div className="sc-stats">
        <article><span>Backend</span><strong>{overview.backend ? 'Hoạt động' : 'Chưa kết nối'}</strong><small>{short(overview.apps?.BE?.current?.commit)}</small></article>
        <article><span>GameServer đã deploy</span><strong>{short(overview.game?.commit)}</strong><small>{overview.game?.branch || '—'} · {overview.game?.duration || '—'} giây/trận</small></article>
        <article><span>Relay</span><strong>{overview.relay?.relay || 'Chưa kết nối'}</strong><small>{overview.relay?.rooms ?? '—'} phòng · {overview.relay?.connections ?? '—'} kết nối</small></article>
      </div>
      <div className="sc-panel"><h2>Phòng đang mở</h2>
        {overview.rooms === null ? <p>Chưa tải được danh sách phòng.</p> : <div className="sc-table"><table><thead><tr><th>Phòng</th><th>Cổng nội bộ</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>{(overview.rooms || []).map((room) => <tr key={room.roomId}><td>{room.roomId}</td><td>{room.port}</td><td>{room.status || '—'}</td><td><button className="btn btn-danger btn-sm" disabled={busy} onClick={() => closeRoom(room.roomId)}>Đóng phòng</button></td></tr>)}</tbody></table>
          {!overview.rooms?.length && <p>Chưa có phòng đang mở.</p>}</div>}
      </div>
    </>}

    {['GAME', 'CLIENT'].includes(tab) && <div className="sc-panel">
      <h2>{names[tab]}</h2>{branchControls(tab)}
      <div className="sc-actions">
        {tab === 'GAME' && <label>Thời gian trận (giây)<input type="number" min="30" max="7200" step="1" value={duration} disabled={busy} onChange={(e) => setDuration(Number(e.target.value))} /></label>}
        <button className="btn btn-primary" disabled={busy || !overview || !selected[tab] || (tab === 'GAME' && (!Number.isInteger(duration) || duration < 30 || duration > 7200))}
          onClick={() => submit({ target: tab, action: 'Build', branch: selected[tab], ...(tab === 'GAME' ? { duration } : {}) })}>
          {tab === 'GAME' ? 'Build GameServer' : 'Build game Windows Release'}
        </button>
        {tab === 'GAME' && <>
          <button className="btn btn-ghost" disabled={busy || !overview} onClick={() => submit({ target: 'GAME', action: 'Backup' })}>Sao lưu server</button>
          <button className="btn btn-ghost" disabled={busy || !overview} onClick={() => submit({ target: 'GAME', action: 'Probe' })}>Kiểm tra bản đang dùng</button>
        </>}
      </div>
      <p className="sc-help">{tab === 'GAME' ? 'Build xong, chọn Deploy ở danh sách phiên bản để áp dụng. Cần chờ các phòng kết thúc trước khi cập nhật server.' : 'Bản Release và ZIP được lưu trên VM. Dùng nút Tải ZIP để tải bản game hoàn chỉnh.'}</p>
    </div>}

    {tab === 'GAME' && <div className="sc-panel"><h2>Kết nối GameServer với Backend</h2>
      <form onSubmit={(e) => { e.preventDefault(); submit({ target: 'GAME', action: 'SaveBackendConfig', backendUrl, serverToken }, 'Lưu cấu hình và khởi động lại Backend? Chỉ thực hiện khi không còn phòng đang mở.') }}>
        <div className="sc-actions">
          <label>Backend URL<input type="url" value={backendUrl} placeholder="http://127.0.0.1:3000" required disabled={busy} onChange={(e) => { setBackendUrl(e.target.value); setBackendDirty(true) }} /></label>
          <label>Server Token<input type="password" value={serverToken} autoComplete="new-password" maxLength={512} placeholder={overview?.gameBackend?.tokenConfigured ? 'Đã có token · để trống để giữ nguyên' : 'Nhập Server Token'} disabled={busy} onChange={(e) => { setServerToken(e.target.value); setBackendDirty(true) }} /></label>
          <button className="btn btn-primary" disabled={busy || !overview?.gameBackend || Boolean(overview?.rooms?.length) || Boolean(overview?.relay?.connections)}>Lưu và áp dụng</button>
        </div>
      </form>
      <p className="sc-help">Đang dùng: {overview?.gameBackend?.activeBackendUrl || 'Chưa tải'}{overview?.gameBackend?.pending ? ' · Có cấu hình chưa áp dụng' : ''}. Áp dụng sẽ khởi động lại BE; phòng mới tự nhận URL và token qua ServerBootstrap. Không cần build lại Unity.</p>
    </div>}

    {tab === 'GAME' && <div className="sc-panel"><h2>Phiên bản và backup trên VM</h2><div className="sc-table">
      <table><thead><tr><th>Phiên bản</th><th>Nhánh / commit</th><th>Thời gian trận</th><th>Thao tác</th></tr></thead><tbody>
        {(overview?.versions || []).map((version) => <tr key={version.kind + version.id}>
          <td>{version.id}<small>{version.kind === 'backup' ? 'Backup' : 'Bản build'}</small></td><td>{version.branch}<small>{short(version.commit)}</small></td><td>{version.duration ?? '—'} giây</td>
          <td><button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => submit({ target: 'GAME', action: version.kind === 'backup' ? 'Rollback' : 'Deploy', version: version.id }, 'Áp dụng bản ' + version.id + '? Server hiện tại sẽ được sao lưu.')}>{version.kind === 'backup' ? 'Khôi phục' : 'Deploy bản này'}</button></td>
        </tr>)}
      </tbody></table>{!overview?.versions?.length && <p>Chưa có dữ liệu phiên bản.</p>}
    </div></div>}

    {tab === 'CLIENT' && <div className="sc-panel"><h2>Bản game trên VM</h2><div className="sc-table">
      <table><thead><tr><th>Phiên bản</th><th>Nhánh / commit</th><th>Kích thước ZIP</th><th>Tải game</th></tr></thead><tbody>
        {(overview?.clientBuilds || []).map((build) => <tr key={build.id}><td>{build.id}<small>{build.development === false ? 'Release' : 'Development'}</small></td><td>{build.branch}<small>{short(build.commit)}</small></td><td>{Math.round(build.bytes / 1024 / 1024)} MB</td><td><button className="btn btn-ghost btn-sm" disabled={Boolean(downloadId) || build.development !== false} onClick={() => download(build)}>{downloadId === build.id ? 'Đang tải…' : 'Tải ZIP Windows'}</button></td></tr>)}
      </tbody></table>{!overview?.clientBuilds?.length && <p>Chưa có bản client trên VM.</p>}
    </div></div>}

    {['BE', 'FE'].includes(tab) && <div className="sc-panel">
      <h2>{names[tab]}</h2><p>Đang dùng: {overview?.apps?.[tab]?.current?.branch || '—'} · {short(overview?.apps?.[tab]?.current?.commit)}</p>
      {branchControls(tab)}<div className="sc-actions">
        <button className="btn btn-primary" disabled={busy || !overview || !selected[tab]} onClick={() => submit({ target: tab, action: 'Deploy', branch: selected[tab] }, 'Cập nhật ' + names[tab] + ' từ nhánh ' + selected[tab] + '?')}>Cập nhật nhánh đã chọn</button>
        <button className="btn btn-ghost" disabled={busy || !overview?.apps?.[tab]?.previous} onClick={() => submit({ target: tab, action: 'Rollback' }, 'Khôi phục code và cấu hình của bản ' + names[tab] + ' trước?')}>Khôi phục bản trước</button>
        <button className="btn btn-ghost" disabled={busy || !overview} onClick={() => submit({ target: tab, action: 'Status' })}>Kiểm tra local + public</button>
      </div><p className="sc-help">VM lấy code, cài package, build và kiểm tra trước khi áp dụng. Khi kích hoạt thất bại, bộ deploy khôi phục bản trước.</p>
    </div>}

    {tab === 'ENV' && <div className="sc-panel">
      <h2>Cấu hình môi trường</h2><div className="sc-actions">
        <label>Ứng dụng<select value={envApp} disabled={busy || envLoading} onChange={(e) => changeEnvApp(e.target.value)}><option>BE</option><option>FE</option></select></label>
        <button className="btn btn-ghost" disabled={busy || envLoading || !overview} onClick={loadEnvironment}>{envLoading ? 'Đang nạp…' : 'Nạp cấu hình đã lưu'}</button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => fileInput.current?.click()}>Nhập file .env</button>
        <input ref={fileInput} type="file" accept=".env,.txt,text/plain" hidden onChange={importEnvironment} />
        <button className="btn btn-ghost" disabled={!envText} onClick={() => setShowEnv(!showEnv)}>{showEnv ? 'Ẩn nội dung' : 'Hiện để sửa'}</button>
        <button className="btn btn-primary" disabled={busy || envLoading || !envText.trim() || !envDirty} onClick={() => submit({ target: envApp, action: 'SaveEnv', env: envText }, 'Lưu cấu hình ' + envApp + ' cho lần deploy tiếp theo?')}>Lưu trên VM</button>
      </div>
      <textarea className="sc-env" aria-label={'Cấu hình ' + envApp} autoComplete="off" spellCheck="false" readOnly={!showEnv || busy || envLoading} value={showEnv ? envText : envText ? '•••••• Nội dung cấu hình đang được ẩn ••••••' : ''} onChange={(e) => { setEnvText(e.target.value); setEnvDirty(true) }} placeholder="Nạp cấu hình đã lưu hoặc nhập file .env." />
      <p className="sc-help">Lưu xong, deploy ở tab Backend/Frontend để áp dụng. Cấu hình chỉ được lưu trên VM. Biến FE VITE_* xuất hiện trong mã trình duyệt; chỉ dùng cho thông tin công khai.</p>
    </div>}

    {job && <div className="sc-panel"><h2>Log tác vụ · {names[job.target] || job.target}</h2>
      <p role="status">{job.status} · {job.message}</p><small>Mã tác vụ: {job.id}</small>
      <pre className="sc-log" aria-label="Log tác vụ">{job.log || 'Đang chờ log…'}{job.result ? '\n' + JSON.stringify(job.result, null, 2) : ''}</pre>
    </div>}
  </section>
}
