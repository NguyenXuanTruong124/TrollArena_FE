/**
 * Placeholder service - auth
 * Sử dụng: import authService from '@/services/authService'
 */
import axiosInstance from '@/services/axiosInstance'

const authService = {
  login: (data) => axiosInstance.post('/auth/login', data),
  logout: () => axiosInstance.post('/auth/logout'),
  getProfile: () => axiosInstance.get('/auth/profile'),
}

export default authService
