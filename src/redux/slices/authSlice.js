import { createSlice } from '@reduxjs/toolkit'
import { ACCESS_TOKEN_KEY, USER_INFO_KEY, AUTH_EXPIRES_AT_KEY, clearAuthStorage, getStoredToken } from '@/services/axiosInstance'

const initialState = {
  user: null,
  token: getStoredToken(),
  isAuthenticated: Boolean(getStoredToken()),
  loading: false,
  error: null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      const { user, token } = action.payload
      state.user = user
      state.token = token
      state.isAuthenticated = true
      sessionStorage.setItem(ACCESS_TOKEN_KEY, token)
      sessionStorage.setItem(AUTH_EXPIRES_AT_KEY, String(Date.now() + 30 * 60 * 1000))
      if (user) {
        sessionStorage.setItem(USER_INFO_KEY, JSON.stringify(user))
      }
      window.dispatchEvent(new Event('auth-change'))
    },
    logout: (state) => {
      state.user = null
      state.token = null
      state.isAuthenticated = false
      clearAuthStorage()
    },
    setLoading: (state, action) => {
      state.loading = action.payload
    },
    setError: (state, action) => {
      state.error = action.payload
    },
  },
})

export const { setCredentials, logout, setLoading, setError } = authSlice.actions
export default authSlice.reducer
