import axiosInstance from './axiosInstance'

/**
 * Service quản lý Game Server (Admin Game Servers API)
 */
const gameServerService = {
  /**
   * Lấy danh sách máy chủ game (Admin Get Game Servers)
   * @param {{ page?: number, limit?: number, search?: string, region?: string, status?: string }} [params]
   * @returns {Promise<{ total: number, page: number, limit: number, totalPages: number, data: Array }>}
   */
  getGameServers: (params = {}) => {
    const query = {
      page: params.page || 1,
      limit: params.limit || 20,
    }
    if (params.search?.trim()) query.search = params.search.trim()
    if (params.region && params.region !== 'all') query.region = params.region
    if (params.status && params.status !== 'all') query.status = params.status

    return axiosInstance.get('/api/admin/game-servers', { params: query })
  },

  /**
   * Lấy chi tiết máy chủ game theo ID
   * @param {string} serverId
   */
  getGameServerDetail: (serverId) => {
    return axiosInstance.get(`/api/admin/game-servers/${serverId}`)
  },

  /**
   * Thêm máy chủ game mới
   * @param {{
   *   ipAddress: string,
   *   port: number,
   *   region: string,
   *   serverVersion: string,
   *   status: string,
   *   maxPlayers: number
   * }} data
   */
  createGameServer: (data) => {
    return axiosInstance.post('/api/admin/game-servers', {
      ipAddress: data.ipAddress,
      port: Number(data.port),
      region: data.region,
      serverVersion: data.serverVersion || '1.0.0',
      status: data.status || 'online',
      maxPlayers: Number(data.maxPlayers) || 4,
    })
  },

  /**
   * Cập nhật thông tin máy chủ game
   * @param {string} serverId
   * @param {{
   *   ipAddress?: string,
   *   port?: number,
   *   region?: string,
   *   serverVersion?: string,
   *   status?: string,
   *   maxPlayers?: number,
   *   currentPlayers?: number
   * }} data
   */
  updateGameServer: (serverId, data) => {
    const payload = {}
    if (data.ipAddress !== undefined) payload.ipAddress = data.ipAddress
    if (data.port !== undefined) payload.port = Number(data.port)
    if (data.region !== undefined) payload.region = data.region
    if (data.serverVersion !== undefined) payload.serverVersion = data.serverVersion
    if (data.status !== undefined) payload.status = data.status
    if (data.maxPlayers !== undefined) payload.maxPlayers = Number(data.maxPlayers)
    if (data.currentPlayers !== undefined) payload.currentPlayers = Number(data.currentPlayers)

    return axiosInstance.patch(`/api/admin/game-servers/${serverId}`, payload)
  },

  /**
   * Xóa vĩnh viễn máy chủ game
   * @param {string} serverId
   */
  deleteGameServer: (serverId) => {
    return axiosInstance.delete(`/api/admin/game-servers/${serverId}`)
  },

  /**
   * Cập nhật heartbeat từ Game Server
   * @param {string} serverId
   * @param {number} currentPlayers
   */
  heartbeat: (serverId, currentPlayers = 0) => {
    return axiosInstance.patch(`/api/game-servers/${serverId}/heartbeat`, {
      currentPlayers: Number(currentPlayers),
    })
  },

  /**
   * Lấy danh sách server cho client/game
   * @param {string} [region]
   */
  getClientGameServers: (region) => {
    const params = region ? { region } : {}
    return axiosInstance.get('/api/game-servers', { params })
  },
}

export default gameServerService
