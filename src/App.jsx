import { Routes, Route, Navigate } from 'react-router-dom'
import HomePage from '@/pages/HomePage'
import LoginPage from '@/pages/LoginPage'
import AdminLayout from '@/admin/AdminLayout'
import DashboardPage from '@/admin/pages/DashboardPage'
import UsersPage from '@/admin/pages/UsersPage'
import CategoriesPage from '@/admin/pages/CategoriesPage'
import ItemsPage from '@/admin/pages/ItemsPage'
import TransactionsPage from '@/admin/pages/TransactionsPage'
import MatchesPage from '@/admin/pages/MatchesPage'
import GameServersPage from '@/admin/pages/GameServersPage'
import AppVersionsPage from '@/admin/pages/AppVersionsPage'
import MapsPage from '@/admin/pages/MapsPage'
import ProtectedRoute from '@/components/ProtectedRoute'
import config from '@/utils/config'

console.log(`🚀 ${config.app.name} v${config.app.version} running on ${config.api.baseUrl}`)

function App() {
  return (
    <Routes>
      {/* Mở lên sẽ chạy trang Login đầu tiên */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/home" element={<HomePage />} />

      {/* Admin routes — yêu cầu đăng nhập */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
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
        <Route path="game-servers" element={<GameServersPage />} />
        <Route path="app-versions" element={<AppVersionsPage />} />
        <Route path="maps" element={<MapsPage />} />
        {/* Catch-all: redirect to dashboard */}
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  )
}

export default App
