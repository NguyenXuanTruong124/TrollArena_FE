import axiosInstance from './axiosInstance'

const userService = {
  getUsers: (params = {}) => {
    const query = {
      page: params.page || 1,
      limit: params.limit || 20,
    }
    if (params.search?.trim()) query.search = params.search.trim()
    if (params.status && params.status !== 'all') query.status = params.status

    return axiosInstance.get('/api/admin/users', { params: query })
  },

  getUserDetail: (userId) => {
    return axiosInstance.get(`/api/admin/users/${userId}`)
  },

  updateUserStatus: (userId, status) => {
    return axiosInstance.patch(`/api/admin/users/${userId}/status`, { status })
  },

  getMe: () => {
    return axiosInstance.get('/api/users/me')
  },
}

export default userService
