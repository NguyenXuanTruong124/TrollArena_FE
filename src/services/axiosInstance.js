import axios from 'axios'
import config from '@/utils/config'

export const ACCESS_TOKEN_KEY = 'access_token'
export const REFRESH_TOKEN_KEY = 'refresh_token'
export const USER_INFO_KEY = 'user_info'

/**
 * Axios instance tập trung với logging debug & refresh token tự động
 * Gọi trực tiếp tới Backend API URL được cấu hình từ .env
 */
const axiosInstance = axios.create({
  baseURL: config.api.baseUrl || 'https://api-capstone-mini.kaelvercula.me',
  timeout: config.api.timeout,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Biến cờ tránh gọi refresh token trùng lặp
let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

// ── 1. Request Interceptor ──────────────────────────────────────
axiosInstance.interceptors.request.use(
  (requestConfig) => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY)
    if (token && !requestConfig.headers.Authorization) {
      requestConfig.headers.Authorization = `Bearer ${token}`
    }

    // Debug logging trong môi trường Dev
    if (import.meta.env.DEV) {
      const method = (requestConfig.method || 'GET').toUpperCase()
      const url = requestConfig.url
      console.log(
        `%c🚀 [API Request] ${method} ${url}`,
        'color: #38bdf8; font-weight: bold;',
        requestConfig.params || requestConfig.data || ''
      )
    }

    return requestConfig
  },
  (error) => Promise.reject(error)
)

// ── 2. Response Interceptor ─────────────────────────────────────
axiosInstance.interceptors.response.use(
  (response) => {
    // Debug logging trong môi trường Dev
    if (import.meta.env.DEV) {
      const method = (response.config.method || 'GET').toUpperCase()
      const url = response.config.url
      console.log(
        `%c✅ [API Response] ${method} ${url}`,
        'color: #4ade80; font-weight: bold;',
        response.data
      )
    }
    return response.data
  },
  async (error) => {
    const originalRequest = error.config

    if (import.meta.env.DEV) {
      const method = (originalRequest?.method || 'GET').toUpperCase()
      const url = originalRequest?.url || 'Unknown URL'
      const status = error.response?.status || 'Network Error'
      console.error(
        `%c❌ [API Error] ${method} ${url} (${status})`,
        'color: #f87171; font-weight: bold;',
        error.response?.data || error.message
      )
    }

    // Xử lý 401 Unauthorized và refresh token
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Không lặp lại nếu chính request refresh-token bị lỗi 401
      if (originalRequest.url?.includes('/api/auth/refresh-token')) {
        localStorage.removeItem(ACCESS_TOKEN_KEY)
        localStorage.removeItem(REFRESH_TOKEN_KEY)
        localStorage.removeItem(USER_INFO_KEY)
        return Promise.reject(error)
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            return axiosInstance(originalRequest)
          })
          .catch((err) => Promise.reject(err))
      }

      originalRequest._retry = true
      isRefreshing = true

      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
      if (!refreshToken) {
        isRefreshing = false
        localStorage.removeItem(ACCESS_TOKEN_KEY)
        localStorage.removeItem(USER_INFO_KEY)
        return Promise.reject(error)
      }

      try {
        // Gọi API refresh token
        const res = await axios.post(`${config.api.baseUrl}/api/auth/refresh-token`, {
          refreshToken,
        })

        const newAccessToken = res.data?.accessToken
        const newRefreshToken = res.data?.refreshToken

        if (newAccessToken) {
          localStorage.setItem(ACCESS_TOKEN_KEY, newAccessToken)
          if (newRefreshToken) {
            localStorage.setItem(REFRESH_TOKEN_KEY, newRefreshToken)
          }

          axiosInstance.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`

          processQueue(null, newAccessToken)
          return axiosInstance(originalRequest)
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null)
        localStorage.removeItem(ACCESS_TOKEN_KEY)
        localStorage.removeItem(REFRESH_TOKEN_KEY)
        localStorage.removeItem(USER_INFO_KEY)
        return Promise.reject(refreshErr)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default axiosInstance
