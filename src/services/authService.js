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

const SESSION_LIFETIME_MS = 30 * 60 * 1000 // 30 phút

const authService = {
  /**
   * Đăng nhập
   * @param {{ username: string, password: string }} credentials
   * @returns {Promise<{ message: string, user: object, accessToken: string, refreshToken: string, expiresIn: number }>}
   */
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

  /**
   * Đăng nhập tự động bằng vé SSO từ Game (1 lần, 60s)
   * @param {string} ticket
   */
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

  /**
   * Làm mới token
   * @param {{ refreshToken?: string }} [params]
   */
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

  /**
   * Đăng xuất
   */
  logout: async () => {
    try {
      await axiosInstance.post('/api/auth/logout')
    } finally {
      clearAuthStorage()
    }
  },

  /**
   * Đổi mật khẩu
   * @param {{ oldPassword: string, newPassword: string, confirmNewPassword: string }} payload
   */
  changePassword: (payload) => {
    return axiosInstance.patch('/api/auth/change-password', payload)
  },

  /**
   * Cập nhật thông tin hồ sơ người dùng (PATCH /api/users/:userId)
   * @param {string} userId
   * @param {{ displayName?: string, avatar?: string }} payload
   */
  updateProfile: async (userId, payload) => {
    const res = await axiosInstance.patch(`/api/users/${userId}`, payload)
    const updatedUser = res?.user || res?.data || res
    if (updatedUser && (updatedUser.id || updatedUser.username)) {
      sessionStorage.setItem(USER_INFO_KEY, JSON.stringify(updatedUser))
      window.dispatchEvent(new Event('auth-change'))
    }
    return res
  },

  /**
   * Lấy thông tin user hiện tại từ sessionStorage (kiểm tra hạn 30 phút)
   */
  getCurrentUser: () => {
    try {
      if (!authService.isAuthenticated()) return null
      const raw = sessionStorage.getItem(USER_INFO_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  },

  /**
   * Lấy thông tin người dùng hiện tại từ backend (GET /api/users/me)
   * Cập nhật thông tin chi tiết và số dư ví (wallet: { coins, gems })
   */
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

  /**
   * Kiểm tra đã đăng nhập chưa và token còn hạn trong 30 phút không
   */
  isAuthenticated: () => {
    const token = getStoredToken()
    return Boolean(token)
  },
}

export default authService
