import axiosInstance from './axiosInstance'

/**
 * Service quản lý người dùng (Admin Users API)
 */
const userService = {
  /**
   * Lấy danh sách người chơi (có phân trang, tìm kiếm, lọc trạng thái)
   * @param {{ page?: number, limit?: number, search?: string, status?: string }} [params]
   * @returns {Promise<{ total: number, page: number, limit: number, totalPages: number, data: Array }>}
   */
  getUsers: (params = {}) => {
    const query = {
      page: params.page || 1,
      limit: params.limit || 20,
    }
    if (params.search?.trim()) query.search = params.search.trim()
    if (params.status && params.status !== 'all') query.status = params.status

    return axiosInstance.get('/api/admin/users', { params: query })
  },

  /**
   * Xem thông tin chi tiết một người chơi (ví tiền, thống kê mua sắm, trận đấu)
   * @param {string} userId UUID của người dùng
   */
  getUserDetail: (userId) => {
    return axiosInstance.get(`/api/admin/users/${userId}`)
  },

  /**
   * Cập nhật trạng thái người chơi (Active / InActive)
   * @param {string} userId UUID của người dùng
   * @param {'Active' | 'InActive'} status Trạng thái mới
   */
  updateUserStatus: (userId, status) => {
    return axiosInstance.patch(`/api/admin/users/${userId}/status`, { status })
  },
}

export default userService
