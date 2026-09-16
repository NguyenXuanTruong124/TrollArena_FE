import axiosInstance from './axiosInstance'

/**
 * Service quản lý bản đồ (Admin Maps API)
 */
const mapService = {
  /**
   * Lấy danh sách tất cả bản đồ (Admin Get Maps)
   * @param {{ page?: number, limit?: number, search?: string, isActive?: boolean | string }} [params]
   * @returns {Promise<{ total: number, page: number, limit: number, totalPages: number, data: Array }>}
   */
  getMaps: (params = {}) => {
    const query = {
      page: params.page || 1,
      limit: params.limit || 20,
    }
    if (params.search?.trim()) query.search = params.search.trim()
    if (params.isActive !== undefined && params.isActive !== 'all' && params.isActive !== '') {
      query.isActive = params.isActive === true || params.isActive === 'true'
    }

    return axiosInstance.get('/api/admin/maps', { params: query })
  },

  /**
   * Lấy chi tiết một bản đồ
   * @param {number | string} mapId
   */
  getMapDetail: (mapId) => {
    return axiosInstance.get(`/api/admin/maps/${mapId}`)
  },

  /**
   * Tạo mới bản đồ
   * @param {{
   *   code: string,
   *   name: string,
   *   description?: string,
   *   maxPlayers: number,
   *   isActive?: boolean
   * }} data
   */
  createMap: (data) => {
    return axiosInstance.post('/api/admin/maps', {
      code: data.code,
      name: data.name,
      description: data.description || '',
      maxPlayers: Number(data.maxPlayers) || 4,
      isActive: data.isActive !== undefined ? data.isActive : true,
    })
  },

  /**
   * Cập nhật bản đồ
   * @param {number | string} mapId
   * @param {{
   *   code?: string,
   *   name?: string,
   *   description?: string,
   *   maxPlayers?: number,
   *   isActive?: boolean
   * }} data
   */
  updateMap: (mapId, data) => {
    return axiosInstance.patch(`/api/admin/maps/${mapId}`, {
      ...data,
      maxPlayers: data.maxPlayers ? Number(data.maxPlayers) : undefined,
    })
  },

  /**
   * Xóa hoặc vô hiệu hóa bản đồ
   * Nếu bản đồ chưa có trận đấu nào sẽ xóa vĩnh viễn,
   * nếu đã có trận đấu sẽ tự động chuyển is_active: false để bảo toàn lịch sử
   * @param {number | string} mapId - ID số của bản đồ (Map ID)
   */
  deleteMap: (mapId) => {
    return axiosInstance.delete(`/api/admin/maps/${mapId}`)
  },

  /**
   * Lấy danh sách các bản đồ đang mở hoạt động (public endpoint, không cần auth)
   * @returns {Promise<Array>} Danh sách bản đồ active
   */
  getActiveMaps: () => {
    return axiosInstance.get('/api/maps')
  },
}

export default mapService
