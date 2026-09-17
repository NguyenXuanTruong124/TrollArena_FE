import axiosInstance, { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, USER_INFO_KEY } from './axiosInstance'

const authService = {
  /**
   * Đăng nhập
   * @param {{ username: string, password: string }} credentials
   * @returns {Promise<{ message: string, user: object, accessToken: string, refreshToken: string, expiresIn: number }>}
   */
  login: async (credentials) => {
    const data = await axiosInstance.post('/api/auth/login', credentials)
    if (data?.accessToken) {
      localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken)
      if (data.refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken)
      }
      if (data.user) {
        localStorage.setItem(USER_INFO_KEY, JSON.stringify(data.user))
      }
    }
    return data
  },

  /**
   * Làm mới token
   * @param {{ refreshToken?: string }} [params]
   */
  refreshToken: async (params) => {
    const refreshToken = params?.refreshToken || localStorage.getItem(REFRESH_TOKEN_KEY)
    const data = await axiosInstance.post('/api/auth/refresh-token', { refreshToken })
    if (data?.accessToken) {
      localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken)
      if (data.refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken)
      }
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
      localStorage.removeItem(ACCESS_TOKEN_KEY)
      localStorage.removeItem(REFRESH_TOKEN_KEY)
      localStorage.removeItem(USER_INFO_KEY)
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
   * Lấy thông tin user hiện tại từ localStorage
   */
  getCurrentUser: () => {
    try {
      const raw = localStorage.getItem(USER_INFO_KEY)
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
      const res = await axiosInstance.get('/api/users/me')
      const user = res?.user || res?.data || res
      if (user && (user.id || user.username)) {
        localStorage.setItem(USER_INFO_KEY, JSON.stringify(user))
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
   * Kiểm tra đã đăng nhập chưa
   */
  isAuthenticated: () => {
    return Boolean(localStorage.getItem(ACCESS_TOKEN_KEY))
  },
}

export default authService
