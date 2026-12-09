import axiosInstance, {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  USER_INFO_KEY,
  AUTH_EXPIRES_AT_KEY,
  SLIDING_SESSION_MS,
  slideAuthSession,
  clearAuthStorage,
  getStoredToken,
} from './axiosInstance'

const SESSION_LIFETIME_MS = 30 * 60 * 1000

const authService = {
  login: async (credentials) => {
    const data = await axiosInstance.post('/api/auth/login', {
      ...credentials,
      clientType: 'web',
    })
    if (data?.accessToken) {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken)
      if (data.refreshToken) {
        sessionStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken)
      }
      if (data.user) {
        sessionStorage.setItem(USER_INFO_KEY, JSON.stringify(data.user))
      }
      slideAuthSession()
      window.dispatchEvent(new Event('auth-change'))
    }
    return data
  },

  ssoLogin: async (ticket) => {
    const data = await axiosInstance.post('/api/auth/sso-login', { ticket })
    if (data?.accessToken) {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken)
      if (data.refreshToken) {
        sessionStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken)
      }
      if (data.user) {
        sessionStorage.setItem(USER_INFO_KEY, JSON.stringify(data.user))
      }
      slideAuthSession()
      window.dispatchEvent(new Event('auth-change'))
    }
    return data
  },

  refreshToken: async (params) => {
    const refreshToken = params?.refreshToken || sessionStorage.getItem(REFRESH_TOKEN_KEY)
    const data = await axiosInstance.post('/api/auth/refresh-token', { refreshToken })
    if (data?.accessToken) {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken)
      if (data.refreshToken) {
        sessionStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken)
      }
      slideAuthSession()
      window.dispatchEvent(new Event('auth-change'))
    }
    return data
  },

  logout: async () => {
    try {
      await axiosInstance.post('/api/auth/logout')
    } finally {
      clearAuthStorage()
    }
  },

  changePassword: (payload) => {
    return axiosInstance.patch('/api/auth/change-password', payload)
  },

  updateProfile: async (userId, payload) => {
    const res = await axiosInstance.patch(`/api/users/${userId}`, payload)
    const updatedUser = res?.user || res?.data || res
    if (updatedUser && (updatedUser.id || updatedUser.username)) {
      sessionStorage.setItem(USER_INFO_KEY, JSON.stringify(updatedUser))
      window.dispatchEvent(new Event('auth-change'))
    }
    return res
  },

  getCurrentUser: () => {
    try {
      if (!authService.isAuthenticated()) return null
      const raw = sessionStorage.getItem(USER_INFO_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  },

  getProfile: async () => {
    try {
      if (!authService.isAuthenticated()) return null
      const res = await axiosInstance.get('/api/users/me')
      const user = res?.user || res?.data || res
      if (user && (user.id || user.username)) {
        sessionStorage.setItem(USER_INFO_KEY, JSON.stringify(user))
        window.dispatchEvent(new Event('auth-change'))
        return user
      }
    } catch (err) {
      console.warn('Failed to fetch /api/users/me:', err)
      return authService.getCurrentUser()
    }
    return authService.getCurrentUser()
  },

  isAuthenticated: () => {
    const token = getStoredToken()
    return Boolean(token)
  },
}

export default authService
