import axiosInstance from './axiosInstance'

const analyticsService = {
  getOverview: () => {
    return axiosInstance.get('/api/admin/analytics/overview')
  },
}

export default analyticsService

