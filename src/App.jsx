import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import HomePage from '@/pages/HomePage'
import TopupPage from '@/pages/TopupPage'
import PaymentSuccessPage from '@/pages/PaymentSuccessPage'
import PaymentCancelPage from '@/pages/PaymentCancelPage'
import PaymentHistoryPage from '@/pages/PaymentHistoryPage'
import ProfilePage from '@/pages/ProfilePage'
import LoginPage from '@/pages/LoginPage'
import AdminLayout from '@/admin/AdminLayout'
import DashboardPage from '@/admin/pages/DashboardPage'
import UsersPage from '@/admin/pages/UsersPage'
import CategoriesPage from '@/admin/pages/CategoriesPage'
import ItemsPage from '@/admin/pages/ItemsPage'
import TransactionsPage from '@/admin/pages/TransactionsPage'
import MatchesPage from '@/admin/pages/MatchesPage'
import ServerControlPage from '@/admin/pages/ServerControlPage'
import AppVersionsPage from '@/admin/pages/AppVersionsPage'
import MapsPage from '@/admin/pages/MapsPage'
import GemPackagesPage from '@/admin/pages/GemPackagesPage'
import ProtectedRoute from '@/components/ProtectedRoute'
import authService from '@/services/authService'
import config from '@/utils/config'

console.log(`🚀 ${config.app.name} v${config.app.version} running on ${config.api.baseUrl}`)

function App() {
  const location = useLocation()
  const navigate = useNavigate()

  // Xử lý tự động đăng nhập khi mở web từ Game qua SSO ticket
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const ticket = params.get('ticket') || params.get('sso_ticket')
    if (ticket) {
      authService
        .ssoLogin(ticket)
        .then(() => {
          params.delete('ticket')
          params.delete('sso_ticket')
          const remaining = params.toString()
          const target =
            location.pathname.includes('/topup') || location.pathname.includes('/nap-gems')
              ? location.pathname + (remaining ? `?${remaining}` : '')
              : '/topup' + (remaining ? `?${remaining}` : '')
          navigate(target, { replace: true })
        })
        .catch((err) => {
          console.warn('[SSO] Đăng nhập tự động thất bại hoặc ticket hết hạn:', err)
          params.delete('ticket')
          params.delete('sso_ticket')
          const remaining = params.toString()
          const target = location.pathname + (remaining ? '?' + remaining : '')
          navigate(target, { replace: true })
        })
    }
  }, [location.search])

  return (
    <Routes>
      {/* Trang Game & Người chơi */}
      <Route path="/" element={<HomePage />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/topup" element={<TopupPage />} />
      <Route path="/nap-gems" element={<TopupPage />} />
      <Route path="/payment/history" element={<PaymentHistoryPage />} />
      <Route path="/history" element={<PaymentHistoryPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Trang kết quả thanh toán PayOS */}
      <Route path="/payment/success" element={<PaymentSuccessPage />} />
      <Route path="/successfulpayment" element={<PaymentSuccessPage />} />
      <Route path="/payment/cancel" element={<PaymentCancelPage />} />

      {/* Admin routes — yêu cầu đăng nhập và đúng quyền admin */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="items" element={<ItemsPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="matches" element={<MatchesPage />} />
        <Route path="server-control" element={<ServerControlPage />} />
        <Route path="app-versions" element={<AppVersionsPage />} />
        <Route path="maps" element={<MapsPage />} />
        <Route path="gem-packages" element={<GemPackagesPage />} />
        {/* Catch-all: redirect to dashboard */}
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  )
}

export default App
