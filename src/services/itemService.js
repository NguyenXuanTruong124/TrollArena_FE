import axiosInstance from './axiosInstance'

/**
 * Service quản lý vật phẩm (Admin Items API)
 */
const itemService = {
  /**
   * Lấy danh sách vật phẩm (mặc định lấy all: true cho trang Admin)
   * @param {{ page?: number, limit?: number, search?: string, categoryId?: string, isActive?: boolean, all?: boolean }} [params]
   */
  getItems: (params = {}) => {
    const query = { all: true, limit: 100, ...params }
    return axiosInstance.get('/api/items', { params: query })
  },

  /**
   * Tạo vật phẩm mới
   * @param {{
   *   name: string,
   *   categoryId: string,
   *   itemType?: string,
   *   price: number,
   *   currencyType?: 'coins' | 'gems',
   *   isActive?: boolean
   * }} data
   */
  createItem: (data) => {
    return axiosInstance.post('/api/admin/items', {
      name: data.name,
      categoryId: data.categoryId,
      itemType: data.itemType || 'weapon',
      price: Number(data.price),
      currencyType: data.currencyType || 'coins',
      isActive: data.isActive !== undefined ? data.isActive : true,
    })
  },

  /**
   * Cập nhật vật phẩm
   * @param {string} itemId UUID của item
   * @param {object} data
   */
  updateItem: (itemId, data) => {
    return axiosInstance.patch(`/api/admin/items/${itemId}`, data)
  },

  /**
   * Vô hiệu hóa bán vật phẩm (Admin Disable Item)
   * @param {string} itemId UUID của item
   */
  disableItem: (itemId) => {
    return axiosInstance.delete(`/api/admin/items/${itemId}`)
  },
}

export default itemService
