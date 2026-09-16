import { Navigate, useLocation } from 'react-router-dom'
import authService from '@/services/authService'

/**
 * Bảo vệ các route admin - chỉ cho phép khi đã đăng nhập
 * Nếu chưa đăng nhập, redirect về /login và lưu lại trang muốn vào
 */
export default function ProtectedRoute({ children }) {
  const location = useLocation()

  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  return children
}
