import axiosInstance from './axiosInstance'

const categoryService = {
  getCategories: (params = {}) => {
    const query = { all: true, ...params }
    return axiosInstance.get('/api/categories', { params: query })
  },

  createCategory: (data) => {
    return axiosInstance.post('/api/admin/categories', {
      name: data.name,
      description: data.description || '',
      isActive: data.isActive !== undefined ? data.isActive : true,
    })
  },

  updateCategory: (categoryId, data) => {
    return axiosInstance.patch(`/api/admin/categories/${categoryId}`, data)
  },
}

export default categoryService
