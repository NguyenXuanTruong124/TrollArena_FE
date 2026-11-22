import axiosInstance from './axiosInstance'

/**
 * Service quản lý lịch sử trận đấu (Admin Matches API)
 */
const matchService = {
  /**
   * Lấy danh sách lịch sử trận đấu (Admin Get Match History)
   * @param {{ page?: number, limit?: number, search?: string, status?: string }} [params]
   * @returns {Promise<{ total: number, page: number, limit: number, totalPages: number, data: Array }>}
   */
  getMatches: (params = {}) => {
    const query = {
      page: params.page || 1,
      limit: params.limit || 20,
    }
    if (params.search?.trim()) query.search = params.search.trim()
    if (params.status && params.status !== 'all') query.status = params.status
    if (params.order) query.order = params.order

    return axiosInstance.get('/api/admin/matches', { params: query })
  },
}

export default matchService
