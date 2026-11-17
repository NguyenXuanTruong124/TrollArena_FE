import axiosInstance from './axiosInstance'

/**
 * Service quản lý gói nạp Gems (Admin Gem Packages API)
 */
const gemPackageService = {
  /**
   * Lấy danh sách gói nạp Gems (Admin)
   * @param {{ search?: string, status?: string }} [params]
   */
  getAdminGemPackages: (params = {}) => {
    return axiosInstance.get('/api/admin/gem-packages', { params })
  },

  /**
   * Tạo gói nạp Gems mới
   * @param {{ name: string, amount_vnd: number, gem_amount: number, description?: string, is_active?: boolean }} data
   */
  createGemPackage: (data) => {
    return axiosInstance.post('/api/admin/gem-packages', data)
  },

  /**
   * Cập nhật thông tin gói nạp Gems
   * @param {string} id UUID gói nạp
   * @param {{ name?: string, amount_vnd?: number, gem_amount?: number, description?: string, is_active?: boolean }} data
   */
  updateGemPackage: (id, data) => {
    return axiosInstance.put(`/api/admin/gem-packages/${id}`, data)
  },

  /**
   * Xóa gói nạp Gems
   * @param {string} id UUID gói nạp
   */
  deleteGemPackage: (id) => {
    return axiosInstance.delete(`/api/admin/gem-packages/${id}`)
  },

  /**
   * Bật/tắt trạng thái hiển thị gói nạp
   * @param {string} id UUID gói nạp
   */
  toggleGemPackageStatus: (id) => {
    return axiosInstance.patch(`/api/admin/gem-packages/${id}/toggle`)
  },
}

export default gemPackageService
