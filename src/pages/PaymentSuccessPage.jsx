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

          <span className="result-badge success-badge">PAYMENT SUCCESSFUL</span>

          <h1 className="result-title">Gem Top-Up Successful!</h1>

          <p className="result-desc">
            Thank you for supporting TrollArena! Gems have been automatically credited to your in-game account.
          </p>

          <div className="result-details">
            {orderCode && (
              <div className="detail-row">
                <span className="detail-label">Order ID:</span>
                <span className="detail-val highlight">#{orderCode}</span>
              </div>
            )}
            <div className="detail-row">
              <span className="detail-label">Status:</span>
              <span className="detail-val success-text">✓ {status === 'PAID' ? 'Paid' : status}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Timestamp:</span>
              <span className="detail-val">{new Date().toLocaleString('en-US')}</span>
            </div>
          </div>

          <div className="result-actions">
            <Link to="/topup" className="btn-result btn-secondary">
              💎 Top-Up More Gems
            </Link>
            <Link to="/" className="btn-result btn-primary">
              🏠 Back to Home
            </Link>
          </div>

          <p className="result-tip">
            💡 Tip: Log in to TrollArena to check your Gems balance and unlock exclusive skins!
          </p>
        </div>
      </div>
    </div>
  )
}
