import { useSearchParams, Link } from 'react-router-dom'
import Navbar from '@/components/Navbar'
import './PaymentSuccessPage.css'

export default function PaymentSuccessPage() {
  const [searchParams] = useSearchParams()
  const orderCode = searchParams.get('orderCode') || searchParams.get('order_code') || searchParams.get('id')
  const status = searchParams.get('status') || 'PAID'

  return (
    <div className="payment-result-page">
      <Navbar />

      <div className="result-container">
        <div className="result-card success-card">
          <div className="result-icon-glow success-glow">
            <span className="result-icon">🎉</span>
          </div>

          <span className="result-badge success-badge">THANH TOÁN THÀNH CÔNG</span>

          <h1 className="result-title">Nạp Gems Thành Công!</h1>

          <p className="result-desc">
            Cảm ơn bạn đã ủng hộ TrollArena! Gems đã được cộng tự động vào tài khoản trò chơi của bạn.
          </p>

          <div className="result-details">
            {orderCode && (
              <div className="detail-row">
                <span className="detail-label">Mã đơn hàng:</span>
                <span className="detail-val highlight">#{orderCode}</span>
              </div>
            )}
            <div className="detail-row">
              <span className="detail-label">Trạng thái:</span>
              <span className="detail-val success-text">✓ {status === 'PAID' ? 'Đã Thanh Toán' : status}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Thời gian:</span>
              <span className="detail-val">{new Date().toLocaleString('vi-VN')}</span>
            </div>
          </div>

          <div className="result-actions">
            <Link to="/topup" className="btn-result btn-secondary">
              💎 Nạp Thêm Gói Khác
            </Link>
            <Link to="/" className="btn-result btn-primary">
              🏠 Về Trang Chủ
            </Link>
          </div>

          <p className="result-tip">
            💡 Mẹo: Đăng nhập vào game TrollArena để kiểm tra số dư Gems và mở hòm skin mới nhất!
          </p>
        </div>
      </div>
    </div>
  )
}
