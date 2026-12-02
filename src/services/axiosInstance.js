import axios from 'axios'
import config from '@/utils/config'

export const ACCESS_TOKEN_KEY = 'access_token'
export const REFRESH_TOKEN_KEY = 'refresh_token'
export const USER_INFO_KEY = 'user_info'
export const AUTH_EXPIRES_AT_KEY = 'auth_expires_at'
export const SLIDING_SESSION_MS = 30 * 60 * 1000 // 30 phút

/**
 * Gia hạn trượt phiên làm việc thêm 30 phút khi người dùng có hoạt động / request
 */
export const slideAuthSession = () => {
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY)
  if (token) {
    sessionStorage.setItem(AUTH_EXPIRES_AT_KEY, String(Date.now() + SLIDING_SESSION_MS))
  }
}

/**
 * Xóa sạch thông tin phiên đăng nhập
 */
export const clearAuthStorage = () => {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  sessionStorage.removeItem(REFRESH_TOKEN_KEY)
  sessionStorage.removeItem(USER_INFO_KEY)
  sessionStorage.removeItem(AUTH_EXPIRES_AT_KEY)
  // Xóa cả localStorage cũ nếu có
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(USER_INFO_KEY)
  localStorage.removeItem(AUTH_EXPIRES_AT_KEY)
  window.dispatchEvent(new Event('auth-change'))
}

/**
 * Lấy token và tự động kiểm tra thời hạn 30 phút
 */
export const getStoredToken = () => {
  const expiresAt = sessionStorage.getItem(AUTH_EXPIRES_AT_KEY)
  if (expiresAt && Date.now() > Number(expiresAt)) {
    clearAuthStorage()
    return null
  }
  return sessionStorage.getItem(ACCESS_TOKEN_KEY)
}

/**
 * Ưu tiên API đã cấu hình; khi chưa cấu hình, dùng BE local cho môi trường localhost.
 */
export const getApiBaseUrl = () => {
  // Vite forwards /api to the configured BE during local development.
  if (import.meta.env.DEV) return ''
  if (config.api.baseUrl?.trim()) return config.api.baseUrl.trim()
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://localhost:3000'
    }
  }
  return config.api.baseUrl || 'https://api-capstone-mini.kaelvercula.me'
}

/**
 * Axios instance tập trung với logging debug & refresh token tự động
 */
const axiosInstance = axios.create({
  baseURL: getApiBaseUrl(),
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
    const token = getStoredToken()
    if (token && !requestConfig.headers.Authorization) {
      requestConfig.headers.Authorization = `Bearer ${token}`
    }

    if (import.meta.env.DEV && !requestConfig.sensitive) {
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
    // Gia hạn trượt phiên đăng nhập thêm 30 phút vì người dùng đang thao tác
    slideAuthSession()

    if (import.meta.env.DEV && !response.config.sensitive) {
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

    if (import.meta.env.DEV && !originalRequest?.sensitive) {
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
      if (originalRequest.url?.includes('/api/auth/refresh-token')) {
        clearAuthStorage()
        return Promise.reject(error)
      }

      const expiresAt = sessionStorage.getItem(AUTH_EXPIRES_AT_KEY)
      if (expiresAt && Date.now() > Number(expiresAt)) {
        clearAuthStorage()
        return Promise.reject(new Error('Session has expired (30 minutes). Please log in again.'))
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

      const refreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY)
      if (!refreshToken) {
        isRefreshing = false
        clearAuthStorage()
        return Promise.reject(error)
      }

      try {
        const res = await axios.post(`${getApiBaseUrl()}/api/auth/refresh-token`, {
          refreshToken,
        })

        const newAccessToken = res.data?.accessToken
        const newRefreshToken = res.data?.refreshToken

        if (newAccessToken) {
          sessionStorage.setItem(ACCESS_TOKEN_KEY, newAccessToken)
          if (newRefreshToken) {
            sessionStorage.setItem(REFRESH_TOKEN_KEY, newRefreshToken)
          }
          slideAuthSession()

          axiosInstance.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`

          processQueue(null, newAccessToken)
          return axiosInstance(originalRequest)
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null)
        clearAuthStorage()
        return Promise.reject(refreshErr)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default axiosInstance
