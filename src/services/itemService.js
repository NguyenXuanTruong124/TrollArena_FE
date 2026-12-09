import axiosInstance from './axiosInstance'

const itemService = {
  getItems: (params = {}) => {
    const query = { all: true, limit: 100, ...params }
    return axiosInstance.get('/api/items', { params: query })
  },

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

  updateItem: (itemId, data) => {
    return axiosInstance.patch(`/api/admin/items/${itemId}`, data)
  },

  disableItem: (itemId) => {
    return axiosInstance.delete(`/api/admin/items/${itemId}`)
  },
}

export default itemService
