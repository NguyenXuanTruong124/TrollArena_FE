import { useState, useEffect, useCallback } from 'react'
import { MagnifyingGlass, Eye, X, ArrowClockwise, WarningCircle } from '@phosphor-icons/react'
import { matchService } from '@/services'
import './MatchesPage.css'

const PAGE_SIZE = 10


function StatusBadge({ status }) {
  const s = status?.toLowerCase()
  const cfg = {
    completed: { cls: 'badge-muted',   dot: 'var(--text-dim)', label: 'Kết thúc' },
    playing:   { cls: 'badge-success', dot: 'var(--success)',  label: '🟢 Đang chơi' },
    waiting:   { cls: 'badge-info',    dot: 'var(--info)',     label: 'Chờ đợi' },
  }[s] || { cls: 'badge-muted', dot: 'var(--text-dim)', label: status }

  return (
    <span className={`badge ${cfg.cls}`}>
      <span className="badge-dot" style={{ background: cfg.dot }} />
      {cfg.label}
    </span>
  )
}

export default function MatchesPage() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [matches, setMatches] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const [errorMsg, setErrorMsg] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  const fetchMatches = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await matchService.getMatches({
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      })

      if (res && res.data) {
        setMatches(res.data)
        setTotal(res.total || res.data.length)
        setTotalPages(res.totalPages || Math.ceil((res.total || res.data.length) / PAGE_SIZE))
      } else {
        throw new Error('Invalid format')
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách trận đấu:', err.message)
      setMatches([])
      setTotal(0)
      setTotalPages(1)
      setErrorMsg(err.response?.data?.message || err.message || 'Không thể kết nối tới máy chủ.')
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch, statusFilter])

  useEffect(() => {
    fetchMatches()
  }, [fetchMatches])

  // Helper tìm winner
  const getWinner = (match) => {
    if (match.status !== 'completed' || !match.match_players?.length) return null
    const top = [...match.match_players].sort((a, b) => (b.score || 0) - (a.score || 0))[0]
    return top?.users?.display_name || top?.users?.username || null
  }

  // Tính thời lượng trận
  const calcDuration = (start, end) => {
    if (!start) return '—'
    if (!end) return null // Đang live
    const diff = Math.floor((new Date(end) - new Date(start)) / 1000)
    if (diff < 0) return '—'
    const m = Math.floor(diff / 60)
    const s = diff % 60
    return `${m}:${String(s).padStart(2, '0')}`
  }

  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Lịch sử trận đấu</h1>
          <p className="page-subtitle">Theo dõi tất cả các trận đấu đang diễn ra và đã kết thúc trên máy chủ.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={fetchMatches} disabled={loading} title="Làm mới">
            <ArrowClockwise size={16} className={loading ? 'spin' : ''} /> Làm mới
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
            <span className="table-title">Danh sách trận đấu</span>
            <span className="table-count">{total}</span>
            <div className="search-box">
              <MagnifyingGlass className="search-box-icon" size={14} />
              <input
                type="search"
                placeholder="Tìm mã trận, bản đồ..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Tìm trận đấu"
              />
            </div>
          </div>
          <div className="table-toolbar-right">
            <div className="tabs">
              {[
                ['all', 'Tất cả'],
                ['playing', 'Đang chơi'],
                ['completed', 'Kết thúc'],
              ].map(([v, l]) => (
                <button
                  key={v}
                  className={`tab-btn ${statusFilter === v ? 'active' : ''}`}
                  onClick={() => {
                    setStatusFilter(v)
                    setPage(1)
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="table-scroll table-fixed" style={{ minHeight: 565 }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Mã trận</th>
                <th>Bản đồ</th>
                <th>Chế độ</th>
                <th>Người chơi</th>
                <th>Máy chủ</th>
                <th>Thời lượng</th>
                <th>Người thắng</th>
                <th>Trạng thái</th>
                <th>Bắt đầu</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', height: 520, color: 'var(--text-muted)' }}>
                    <ArrowClockwise size={20} className="spin" style={{ marginRight: 8, verticalAlign: 'middle' }} />
                    Đang tải danh sách trận đấu...
                  </td>
                </tr>
              ) : matches.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', height: 520, color: 'var(--text-dim)' }}>
                    Không tìm thấy trận đấu nào
                  </td>
                </tr>
              ) : (
                <>
                  {matches.map((m) => {
                    const playerCount = m.match_players?.length || 0
                    const maxPlayer = m.maps?.max_players || m.maps?.maxPlayers || 4
                    const duration = calcDuration(m.start_time, m.end_time)
                    const winner = getWinner(m)

                    return (
                      <tr key={m.id}>
                        <td className="match-id" title={m.id}>
                          {m.id.slice(0, 8)}...
                        </td>
                        <td className="match-map-name">{m.maps?.name || `Map #${m.map_id}`}</td>
                        <td>
                          <span className="badge badge-purple">{m.game_mode || 'Battle'}</span>
                        </td>
                        <td>
                          <div className="match-players-cell">
                            <span className="match-players-count">{playerCount}</span>
                            <span className="match-players-max">/ {maxPlayer}</span>
                            <div className="match-progress-track">
                              <div
                                className="match-progress-fill"
                                style={{ width: `${Math.min(100, (playerCount / maxPlayer) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
                          {m.game_servers?.ip_address ? `${m.game_servers.ip_address}:${m.game_servers.port}` : '—'}
                        </td>
                        <td style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text-muted)' }}>
                          {duration || (m.status === 'playing' ? (
                            <span className="match-live-tag">
                              <span className="match-live-dot" /> LIVE
                            </span>
                          ) : '—')}
                        </td>
                        <td>
                          {winner ? (
                            <span className="match-winner">🏆 {winner}</span>
                          ) : (
                            <span className="match-no-winner">—</span>
                          )}
                        </td>
                        <td>
                          <StatusBadge status={m.status} />
                        </td>
                        <td style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text-muted)' }}>
                          {m.start_time ? new Date(m.start_time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '—'}
                        </td>
                        <td>
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => setSelected(m)}
                            aria-label={`Xem ${m.id}`}
                          >
                            <Eye size={15} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                  {Array.from({ length: Math.max(0, PAGE_SIZE - matches.length) }).map((_, i) => (
                    <tr key={`filler-${i}`} className="filler-row" aria-hidden="true" style={{ height: 53 }}>
                      <td colSpan={10} style={{ borderBottom: '1px solid var(--divider)', pointerEvents: 'none', userSelect: 'none' }}>
                        &nbsp;
                      </td>
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span className="pagination-info">
            Trang {page} / {totalPages} ({total} trận đấu)
          </span>
          <div className="pagination-controls">
            <button className="page-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Trước">
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>
                {p}
              </button>
            ))}
            <button
              className="page-btn"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Sau"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {/* Match Detail Modal */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2 className="modal-title">Chi tiết trận: {selected.id.slice(0, 13)}...</h2>
              <button className="modal-close" onClick={() => setSelected(null)} aria-label="Đóng">
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="match-modal-grid">
                <div className="match-detail-item">
                  <div className="match-detail-label">Bản đồ</div>
                  <div className="match-detail-val">{selected.maps?.name || '—'}</div>
                </div>
                <div className="match-detail-item">
                  <div className="match-detail-label">Máy chủ</div>
                  <div className="match-detail-val">
                    {selected.game_servers?.ip_address ? `${selected.game_servers.ip_address}:${selected.game_servers.port}` : '—'}
                  </div>
                </div>
                <div className="match-detail-item">
                  <div className="match-detail-label">Chế độ chơi</div>
                  <div className="match-detail-val">{selected.game_mode || '—'}</div>
                </div>
                <div className="match-detail-item">
                  <div className="match-detail-label">Trạng thái</div>
                  <div className="match-detail-val">
                    <StatusBadge status={selected.status} />
                  </div>
                </div>
              </div>

              {selected.match_players?.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <h4 style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>Bảng xếp hạng người chơi:</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {selected.match_players.map((mp, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          background: 'var(--surface-2)',
                          padding: '8px 12px',
                          borderRadius: 'var(--r-sm)',
                          fontSize: 13,
                        }}
                      >
                        <span style={{ fontWeight: 600 }}>
                          #{mp.rank || idx + 1} {mp.users?.display_name || mp.users?.username || 'Người chơi'} ({mp.team || 'Solo'})
                        </span>
                        <span style={{ color: 'var(--warning)', fontFamily: 'var(--mono)', fontWeight: 600 }}>
                          ⭐ {mp.score || 0} pts | +{mp.reward_coins || 0} Coins
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setSelected(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
