import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

/**
 * AuthProvider - wrap App để cung cấp auth state toàn cục
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)

  const value = { user, setUser }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/**
 * useAuth hook - dùng trong component con
 */
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export default AuthContext
