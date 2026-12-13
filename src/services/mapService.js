import axiosInstance from './axiosInstance'

const mapService = {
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

  getMapDetail: (mapId) => {
    return axiosInstance.get(`/api/admin/maps/${mapId}`)
  },

  createMap: (data) => {
    return axiosInstance.post('/api/admin/maps', {
      code: data.code,
      name: data.name,
      description: data.description || '',
      maxPlayers: Number(data.maxPlayers) || 4,
      isActive: data.isActive !== undefined ? data.isActive : true,
    })
  },

  updateMap: (mapId, data) => {
    return axiosInstance.patch(`/api/admin/maps/${mapId}`, {
      ...data,
      maxPlayers: data.maxPlayers ? Number(data.maxPlayers) : undefined,
    })
  },

  deleteMap: (mapId) => {
    return axiosInstance.delete(`/api/admin/maps/${mapId}`)
  },

  getActiveMaps: () => {
    return axiosInstance.get('/api/maps')
  },
}

export default mapService
