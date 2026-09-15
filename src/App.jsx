import { Routes, Route } from 'react-router-dom'
import HomePage from '@/pages/HomePage'
import LoginPage from '@/pages/LoginPage'
import config from '@/utils/config'

console.log(`🚀 ${config.app.name} v${config.app.version} running on ${config.api.baseUrl}`)

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      {/* TODO: thêm routes khác ở đây */}
    </Routes>
  )
}

export default App
