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

          <span className="result-badge cancel-badge">TRANSACTION CANCELLED</span>

          <h1 className="result-title">Payment Incomplete</h1>

          <p className="result-desc">
            The top-up transaction was cancelled or timed out. No funds have been deducted from your account.
          </p>

          {orderCode && (
            <div className="result-details">
              <div className="detail-row">
                <span className="detail-label">Order ID:</span>
                <span className="detail-val">#{orderCode}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Status:</span>
                <span className="detail-val cancel-text">Cancelled</span>
              </div>
            </div>
          )}

          <div className="result-actions">
            <Link to="/topup" className="btn-result btn-primary">
              🔄 Retry Transaction
            </Link>
            <Link to="/" className="btn-result btn-secondary">
              🏠 Back to Home
            </Link>
          </div>

          <p className="result-tip">
            Need payment support? Please reach out to the TrollArena team on our community Discord.
          </p>
        </div>
      </div>
    </div>
  )
}
