import { useSearchParams, Link } from 'react-router-dom'
import Navbar from '@/components/Navbar'
import './PaymentSuccessPage.css'

export default function PaymentCancelPage() {
  const [searchParams] = useSearchParams()
  const orderCode = searchParams.get('orderCode') || searchParams.get('id')

  return (
    <div className="payment-result-page">
      <Navbar />

      <div className="result-container">
        <div className="result-card cancel-card">
          <div className="result-icon-glow cancel-glow">
            <span className="result-icon">⚠️</span>
          </div>

          <span className="result-badge cancel-badge">GIAO DỊCH BỊ HỦY</span>

          <h1 className="result-title">Thanh Toán Chưa Hoàn Tất</h1>

          <p className="result-desc">
            Giao dịch thanh toán nạp Gems đã bị hủy hoặc hết thời gian chờ. Tài khoản của bạn chưa bị trừ tiền.
          </p>

          {orderCode && (
            <div className="result-details">
              <div className="detail-row">
                <span className="detail-label">Mã đơn hàng:</span>
                <span className="detail-val">#{orderCode}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Trạng thái:</span>
                <span className="detail-val cancel-text">Đã Hủy (Cancelled)</span>
              </div>
            </div>
          )}

          <div className="result-actions">
            <Link to="/topup" className="btn-result btn-primary">
              🔄 Thử Lại Giao Dịch
            </Link>
            <Link to="/" className="btn-result btn-secondary">
              🏠 Về Trang Chủ
            </Link>
          </div>

          <p className="result-tip">
            Cần hỗ trợ thanh toán? Vui lòng liên hệ đội ngũ TrollArena qua kênh Discord cộng đồng.
          </p>
        </div>
      </div>
    </div>
  )
}
