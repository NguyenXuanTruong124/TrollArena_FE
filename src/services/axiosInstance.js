import axios from 'axios'
import config from '@/utils/config'

const ACCESS_TOKEN_KEY = 'access_token'

/**
 * Axios instance với baseURL và timeout lấy từ .env
 * Sử dụng: import axiosInstance from '@/services/axiosInstance'
 */
const axiosInstance = axios.create({
  baseURL: config.api.baseUrl,
  timeout: config.api.timeout,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor - đính kèm access token
axiosInstance.interceptors.request.use(
  (requestConfig) => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY)
    if (token) {
      requestConfig.headers.Authorization = `Bearer ${token}`
    }
    return requestConfig
  },
  (error) => Promise.reject(error)
)

// Response interceptor - xử lý lỗi toàn cục
axiosInstance.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      // TODO: refresh token hoặc logout
      localStorage.removeItem(ACCESS_TOKEN_KEY)
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default axiosInstance

