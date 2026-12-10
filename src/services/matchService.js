import axiosInstance from './axiosInstance'

const matchService = {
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
