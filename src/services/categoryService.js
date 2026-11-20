import axiosInstance from './axiosInstance'

/**
 * Service quản lý danh mục (Admin Categories API)
 */
const categoryService = {
  /**
   * Lấy danh sách danh mục (mặc định lấy all: true cho trang Admin)
   * @param {{ page?: number, limit?: number, search?: string, all?: boolean }} [params]
   */
  getCategories: (params = {}) => {
    const query = { all: true, ...params }
    return axiosInstance.get('/api/categories', { params: query })
  },

  /**
   * Tạo danh mục mới
   * @param {{ name: string, description: string, isActive?: boolean }} data
   * @returns {Promise<{ id: string, name: string, description: string, is_active: boolean }>}
   */
  createCategory: (data) => {
    return axiosInstance.post('/api/admin/categories', {
      name: data.name,
      description: data.description || '',
      isActive: data.isActive !== undefined ? data.isActive : true,
    })
  },

  /**
   * Cập nhật danh mục
   * @param {string} categoryId UUID danh mục
   * @param {{ name?: string, description?: string, isActive?: boolean }} data
   */
  updateCategory: (categoryId, data) => {
    return axiosInstance.patch(`/api/admin/categories/${categoryId}`, data)
  },
}

export default categoryService
