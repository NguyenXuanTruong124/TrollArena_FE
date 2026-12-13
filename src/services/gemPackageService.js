import axiosInstance from './axiosInstance'

const gemPackageService = {
  getAdminGemPackages: (params = {}) => {
    return axiosInstance.get('/api/admin/gem-packages', { params })
  },

  createGemPackage: (data) => {
    return axiosInstance.post('/api/admin/gem-packages', data)
  },

  updateGemPackage: (id, data) => {
    return axiosInstance.put(`/api/admin/gem-packages/${id}`, data)
  },

  deleteGemPackage: (id) => {
    return axiosInstance.delete(`/api/admin/gem-packages/${id}`)
  },

  toggleGemPackageStatus: (id) => {
    return axiosInstance.patch(`/api/admin/gem-packages/${id}/toggle`)
  },
}

export default gemPackageService
