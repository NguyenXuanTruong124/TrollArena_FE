import { Navigate, useLocation } from 'react-router-dom'
import authService from '@/services/authService'

/**
 * Bảo vệ route bằng phiên đăng nhập và requiredRole khi được yêu cầu.
 * Nếu chưa đăng nhập, redirect về /login và lưu lại trang muốn vào
 */
export default function ProtectedRoute({ children, requiredRole }) {
  const location = useLocation()

  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (requiredRole && authService.getCurrentUser()?.role?.toLowerCase() !== requiredRole) {
    return <Navigate to="/" replace />
  }

  return children
}
