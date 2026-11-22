import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import Navbar from '@/components/Navbar'
import paymentService from '@/services/paymentService'
import authService from '@/services/authService'
import './TopupPage.css'

export default function TopupPage() {
  const navigate = useNavigate()
  const location = useLocation()

  const [packages, setPackages] = useState([])
  const [conversionRateText, setConversionRateText] = useState(
    'Select a top-up package to receive the corresponding amount of Gems'
  )
  const [selectedPackage, setSelectedPackage] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // State thanh toán In-App QR
  const [paymentResult, setPaymentResult] = useState(null)
  const [countdown, setCountdown] = useState(600) // 10 phút đếm ngược
  const [isPaidSuccess, setIsPaidSuccess] = useState(false)
  const [copiedField, setCopiedField] = useState(null)
  const [checkingManual, setCheckingManual] = useState(false)
  const [cancellingOrder, setCancellingOrder] = useState(false)

  const [currentUser, setCurrentUser] = useState(authService.getCurrentUser())
  const isAuthenticated = Boolean(currentUser && authService.isAuthenticated())

  // Đồng bộ và làm mới thông tin số dư người dùng
  useEffect(() => {
    const updateUser = () => setCurrentUser(authService.getCurrentUser())
    updateUser()

    if (authService.isAuthenticated()) {
      authService
        .getProfile()
        .then((fresh) => {
          if (fresh) setCurrentUser(fresh)
        })
        .catch(() => {})
    }

    window.addEventListener('storage', updateUser)
    window.addEventListener('auth-change', updateUser)
    return () => {
      window.removeEventListener('storage', updateUser)
      window.removeEventListener('auth-change', updateUser)
    }
  }, [])

  const userGems =
    currentUser?.wallet?.gems ??
    currentUser?.wallets?.gems ??
    currentUser?.gems ??
    currentUser?.gem ??
    0

  const userCoins =
    currentUser?.wallet?.coins ??
    currentUser?.wallets?.coins ??
    currentUser?.coins ??
    currentUser?.coin ??
    0

  // Load packages from API
  useEffect(() => {
    let isMounted = true
    async function loadPackages() {
      try {
        setLoading(true)
        const res = await paymentService.getPackages()
        if (isMounted && res) {
          const list = res.packages || res.data || res
          if (Array.isArray(list)) {
            setPackages(list)
            if (location.state?.selectedPackageId) {
              const matched = list.find((p) => p.id === location.state.selectedPackageId)
              if (matched) setSelectedPackage(matched)
              else if (list.length > 0) setSelectedPackage(list[0])
            } else if (list.length > 0) {
              const defaultPkg = list.find((p) => p.isPopular) || list[0]
              setSelectedPackage(defaultPkg)
            } else {
              setSelectedPackage(null)
            }
          }
          if (res.conversionRateText) {
            if (res.conversionRateText === 'Chọn gói nạp để nhận Gems tương ứng') {
              setConversionRateText('Select a top-up package to receive the corresponding amount of Gems')
            } else {
              setConversionRateText(res.conversionRateText)
            }
          }
        }
      } catch (err) {
        console.warn('Could not fetch packages from API, using fallback data:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadPackages()
    return () => {
      isMounted = false
    }
  }, [location.state])

  // Đếm ngược thời gian phiên thanh toán
  useEffect(() => {
    if (!paymentResult || countdown <= 0 || isPaidSuccess) return
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [paymentResult, countdown, isPaidSuccess])

  // Tự động Polling kiểm tra trạng thái đơn nạp và cộng Gems khi QR Modal đang mở
  useEffect(() => {
    if (!paymentResult || isPaidSuccess) return

    const orderCode = paymentResult.orderCode || paymentResult.transactionId
    const initialGems = userGems

    const interval = setInterval(async () => {
      try {
        // 1. Chủ động tra cứu trạng thái đơn hàng (backend sẽ gọi PayOS để đồng bộ và cộng Gems nếu đã thanh toán)
        if (orderCode) {
          const detail = await paymentService.getPaymentDetail(orderCode)
          if (detail && (detail.status === 'completed' || detail.status === 'PAID')) {
            const freshUser = await authService.getProfile()
            if (freshUser) setCurrentUser(freshUser)
            setIsPaidSuccess(true)
            clearInterval(interval)
            return
          }
        }

        // 2. Dự phòng: Kiểm tra xem số Gems có tăng lên không
        const freshUser = await authService.getProfile()
        if (freshUser) {
          const newGems =
            freshUser?.wallet?.gems ??
            freshUser?.wallets?.gems ??
            freshUser?.gems ??
            0
          if (newGems > initialGems) {
            setCurrentUser(freshUser)
            setIsPaidSuccess(true)
            clearInterval(interval)
          }
        }
      } catch (err) {
        // silent polling catch
      }
    }, 2500)

    return () => clearInterval(interval)
  }, [paymentResult, isPaidSuccess, userGems])

  // Handle Checkout Action
  const handleCheckout = async () => {
    if (!selectedPackage) return

    // 1. Kiểm tra đăng nhập
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: '/topup',
          selectedPackageId: selectedPackage.id,
        },
      })
      return
    }

    // 2. Tạo đơn thanh toán & hiển thị trực tiếp QR Code trên trang
    try {
      setSubmitting(true)
      setError('')
      const payload = {
        packageId: selectedPackage.id,
        amount: selectedPackage.amountVnd,
      }

      const res = await paymentService.createPayment(payload)

      if (res && (res.qrCode || res.checkoutUrl)) {
        setPaymentResult(res)
        setCountdown(600) // Reset 10 minutes
        setIsPaidSuccess(false)
      } else {
        throw new Error(res?.message || 'Did not receive payment data from PayOS gateway.')
      }
    } catch (err) {
      console.error('Payment initiation error:', err)
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Payment initiation failed. Please try again.'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // Copy to clipboard
  const copyToClipboard = (text, fieldName) => {
    if (!text) return
    navigator.clipboard.writeText(String(text))
    setCopiedField(fieldName)
    setTimeout(() => setCopiedField(null), 2000)
  }

  // Manual check when user clicks "I Have Transferred"
  const handleCheckManual = async () => {
    try {
      setCheckingManual(true)
      const orderCode = paymentResult?.orderCode || paymentResult?.transactionId

      if (orderCode) {
        const detail = await paymentService.getPaymentDetail(orderCode)
        if (detail && (detail.status === 'completed' || detail.status === 'PAID')) {
          const freshUser = await authService.getProfile()
          if (freshUser) setCurrentUser(freshUser)
          setIsPaidSuccess(true)
          return
        }
      }

      const freshUser = await authService.getProfile()
      if (freshUser) {
        setCurrentUser(freshUser)
        const newGems =
          freshUser?.wallet?.gems ??
          freshUser?.wallets?.gems ??
          freshUser?.gems ??
          0
        if (newGems > userGems) {
          setIsPaidSuccess(true)
        }
      }
    } catch (err) {
      console.warn('Manual payment check error:', err)
    } finally {
      setCheckingManual(false)
    }
  }

  // Cancel order
  const handleCancelOrder = async () => {
    if (!paymentResult?.orderCode) {
      setPaymentResult(null)
      return
    }

    if (window.confirm(`Are you sure you want to cancel order #${paymentResult.orderCode}?`)) {
      try {
        setCancellingOrder(true)
        await paymentService.cancelPayment(paymentResult.orderCode)
      } catch (err) {
        console.warn('Cancel payment error:', err)
      } finally {
        setCancellingOrder(false)
        setPaymentResult(null)
      }
    }
  }

  const formatVND = (num) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num)
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="topup-page">
      <Navbar />

      <div className="topup-container">
        {/* Header Title */}
        <div className="topup-header">
          <div className="topup-pill">
            <span className="pill-icon">💎</span>
            <span>OFFICIAL GEMS TOP-UP PORTAL</span>
          </div>
          <h1 className="topup-title">TrollArena Gem Top-Up</h1>
          <p className="topup-subtitle">{conversionRateText}</p>
        </div>

        {/* User Auth & Balance Bar */}
        <div className="topup-user-bar">
          <div className="user-bar-left">
            <span className="user-icon">👤</span>
            <div>
              <div className="user-label">Receiving Account:</div>
              <div className="user-val">
                {isAuthenticated ? (
                  <>
                    <strong className="user-highlight">{currentUser?.username}</strong>
                    {currentUser?.role && <span className="user-badge">{currentUser.role}</span>}
                  </>
                ) : (
                  <span className="user-guest">Not signed in (Please sign in before checkout)</span>
                )}
              </div>
            </div>
          </div>

          {/* User Balance Display */}
          {isAuthenticated && (
            <div className="user-bar-balances">
              <div className="balance-item balance-gems">
                <span className="bal-label">Gems Balance:</span>
                <strong className="bal-val">💎 {userGems.toLocaleString()}</strong>
              </div>
              {userCoins > 0 && (
                <div className="balance-item balance-coins">
                  <span className="bal-label">Gold Balance:</span>
                  <strong className="bal-val">🪙 {userCoins.toLocaleString()}</strong>
                </div>
              )}
            </div>
          )}

          <div className="user-bar-right">
            {!isAuthenticated ? (
              <Link
                to="/login"
                state={{ from: '/topup', selectedPackageId: selectedPackage?.id }}
                className="topup-login-btn"
              >
                🔑 Sign In Now
              </Link>
            ) : (
              <div className="user-bar-actions">
                <Link to="/payment/history" className="topup-history-link-btn" title="View transaction history">
                  📜 Top-Up History
                </Link>
                <div className="auth-confirmed">
                  <span className="confirmed-dot" />
                  Connected
                </div>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="topup-alert-error" role="alert">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* Main Content Layout */}
        <div className="topup-content-grid">
          {/* Left: Packages Grid */}
          <div className="packages-section">
            <h2 className="section-heading">
              <span>1</span> Select Gem Package
            </h2>

            {loading ? (
              <div className="packages-loading">
                <div className="loading-spinner" />
                <span>Loading gem packages...</span>
              </div>
            ) : packages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--text-muted, #94a3b8)' }}>
                No top-up packages currently available. Please check back later!
              </div>
            ) : (
              <div className="packages-grid">
                {packages.map((pkg) => {
                  const isSelected = selectedPackage?.id === pkg.id
                  const totalGems = pkg.totalGems ?? pkg.gem_amount ?? pkg.gemAmount ?? 0
                  return (
                    <div
                      key={pkg.id}
                      className={`package-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => setSelectedPackage(pkg)}
                    >
                      <div className="pkg-icon-wrap">
                        <span className="pkg-icon">
                          {totalGems >= 4000 ? '👑' : totalGems >= 1000 ? '🏆' : totalGems >= 300 ? '📦' : '💎'}
                        </span>
                      </div>

                      <div className="pkg-name">{pkg.name}</div>

                      <div className="pkg-gems-total">
                        <span className="gem-number">{totalGems.toLocaleString()}</span>
                        <span className="gem-text">GEMS</span>
                      </div>

                      {pkg.description && (
                        <div className="pkg-breakdown" style={{ color: 'var(--text-muted, #94a3b8)' }}>
                          {pkg.description}
                        </div>
                      )}

                      <div className="pkg-price">{formatVND(pkg.amountVnd ?? pkg.amount_vnd)}</div>

                      <div className="pkg-select-indicator">
                        {isSelected ? '✓ Selected' : 'Select Package'}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Right: Payment Summary Card */}
          <div className="summary-section">
            <div className="summary-card">
              <h2 className="summary-title">
                <span>2</span> Payment Details
              </h2>

              {selectedPackage ? (
                <div className="summary-body">
                  <div className="summary-row">
                    <span className="summary-label">Selected Package:</span>
                    <span className="summary-val highlight">{selectedPackage.name}</span>
                  </div>

                  {isAuthenticated && (
                    <div className="summary-row">
                      <span className="summary-label">Current Gems Balance:</span>
                      <span className="summary-val current-gems-val">
                        💎 {userGems.toLocaleString()} Gems
                      </span>
                    </div>
                  )}

                  <div className="summary-row">
                    <span className="summary-label">Gems Received:</span>
                    <span className="summary-val gems-val">
                      +{(selectedPackage.totalGems ?? selectedPackage.gem_amount ?? selectedPackage.gemAmount ?? 0).toLocaleString()} Gems
                    </span>
                  </div>

                  {isAuthenticated && (
                    <div className="summary-row after-topup-row">
                      <span className="summary-label">Total Gems After Top-Up:</span>
                      <span className="summary-val after-topup-val">
                        💎 {(userGems + (selectedPackage.totalGems ?? selectedPackage.gem_amount ?? selectedPackage.gemAmount ?? 0)).toLocaleString()} Gems
                      </span>
                    </div>
                  )}

                  <div className="summary-row">
                    <span className="summary-label">Payment Method:</span>
                    <span className="summary-val payos-val">
                      ⚡ Instant VietQR Code Scan
                    </span>
                  </div>

                  <div className="summary-divider" />

                  <div className="summary-row total-row">
                    <span className="summary-label">Total Payment:</span>
                    <span className="summary-val total-price">
                      {formatVND(selectedPackage.amountVnd)}
                    </span>
                  </div>

                  {/* Payment Button */}
                  <div className="summary-actions">
                    {isAuthenticated ? (
                      <button
                        className="btn-pay-now"
                        onClick={handleCheckout}
                        disabled={submitting}
                      >
                        {submitting ? (
                          <>
                            <span className="loading-spinner-sm" />
                            <span>Creating VietQR payment code...</span>
                          </>
                        ) : (
                          <>
                            <span>⚡</span>
                            <span>SHOW PAYMENT QR CODE</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        className="btn-login-first"
                        onClick={handleCheckout}
                      >
                        <span>🔑</span>
                        <span>SIGN IN TO PAY</span>
                      </button>
                    )}
                  </div>

                  <p className="summary-security-note">
                    🔒 VietQR code and bank transfer details will be displayed directly on this page. Simply scan with your banking or e-wallet app, and Gems will be automatically credited.
                  </p>
                </div>
              ) : (
                <p className="no-pkg-selected">Please select a Gem package on the left</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── IN-APP QR CODE & PAYMENT MODAL ─────────────────── */}
      {paymentResult && (
        <div className="qr-modal-overlay">
          <div className="qr-modal-container">
            {/* Modal Header */}
            <div className="qr-modal-header">
              <div className="modal-header-left">
                <span className="qr-badge">VIETQR 24/7</span>
                <span className="qr-order-id">Order #{paymentResult.orderCode}</span>
              </div>
              <div className="modal-header-right">
                <span className={`qr-timer ${countdown < 60 ? 'timer-urgent' : ''}`}>
                  ⏳ {formatTime(countdown)}
                </span>
                <button
                  className="qr-close-btn"
                  onClick={handleCancelOrder}
                  disabled={cancellingOrder}
                  aria-label="Close or cancel transaction"
                  title="Close / Cancel order"
                >
                  ✕
                </button>
              </div>
            </div>

            {isPaidSuccess ? (
              /* Success View */
              <div className="qr-success-view">
                <div className="success-icon-bounce">🎉</div>
                <h3 className="success-title">Gem Top-Up Successful!</h3>
                <p className="success-subtitle">
                  Payment successfully received! Credited <strong>+{paymentResult.gemAmount} Gems</strong> to account <strong>{currentUser?.username}</strong>.
                </p>
                <div className="success-balance-card">
                  <span>New Gems Balance:</span>
                  <strong>💎 {userGems.toLocaleString()} Gems</strong>
                </div>
                <button
                  className="btn-finish"
                  onClick={() => setPaymentResult(null)}
                >
                  ✓ Complete &amp; Continue
                </button>
              </div>
            ) : (
              /* Normal Pending QR View */
              <div className="qr-modal-body">
                {/* Left Side: QR Display */}
                <div className="qr-box-column">
                  <div className="qr-canvas-card">
                    <div className="qr-logo-row">
                      <span className="vietqr-brand">VietQR</span>
                      <span className="napas-brand">NAPAS 247</span>
                    </div>

                    <div className="qr-image-wrapper">
                      {paymentResult.qrCode ? (
                        <QRCodeSVG
                          value={paymentResult.qrCode}
                          size={210}
                          level="M"
                          includeMargin={true}
                        />
                      ) : (
                        <img
                          src={`https://img.vietqr.io/image/${paymentResult.bin || '970422'}-${paymentResult.accountNumber}-compact2.png?amount=${paymentResult.amount}&addInfo=${encodeURIComponent(paymentResult.description)}&accountName=${encodeURIComponent(paymentResult.accountName)}`}
                          alt="VietQR Code"
                          className="qr-img-fallback"
                        />
                      )}
                      <div className="qr-scan-line" />
                    </div>

                    <div className="qr-hint">
                      <span>📱 Open Banking / E-Wallet App to Scan QR</span>
                    </div>
                  </div>

                  <div className="qr-status-live">
                    <span className="status-pulse-dot" />
                    <span>Waiting for automatic transfer confirmation...</span>
                  </div>
                </div>

                {/* Right Side: Bank Transfer Info */}
                <div className="qr-info-column">
                  <h3 className="info-column-title">Manual Transfer Details</h3>
                  <p className="info-column-desc">
                    Scan the QR code or transfer using the exact details below:
                  </p>

                  <div className="bank-info-table">
                    {/* Ngân hàng */}
                    <div className="bank-info-row">
                      <span className="info-label">Bank:</span>
                      <span className="info-val">
                        <strong>MBBank (Military Commercial Joint Stock Bank)</strong>
                      </span>
                    </div>

                    {/* Chủ tài khoản */}
                    <div className="bank-info-row">
                      <span className="info-label">Account Name:</span>
                      <span className="info-val font-bold">
                        {paymentResult.accountName || 'CAO THIEN PHUC'}
                      </span>
                    </div>

                    {/* Số tài khoản */}
                    <div className="bank-info-row highlight-row">
                      <span className="info-label">Account Number:</span>
                      <div className="info-val-copy">
                        <strong className="account-number-text">
                          {paymentResult.accountNumber || 'VQRQAMCAP8240'}
                        </strong>
                        <button
                          className={`copy-btn ${copiedField === 'acc' ? 'copied' : ''}`}
                          onClick={() => copyToClipboard(paymentResult.accountNumber, 'acc')}
                        >
                          {copiedField === 'acc' ? '✓ Copied' : '📋 Copy'}
                        </button>
                      </div>
                    </div>

                    {/* Số tiền */}
                    <div className="bank-info-row highlight-row">
                      <span className="info-label">Amount:</span>
                      <div className="info-val-copy">
                        <strong className="amount-text">{formatVND(paymentResult.amount)}</strong>
                        <button
                          className={`copy-btn ${copiedField === 'amount' ? 'copied' : ''}`}
                          onClick={() => copyToClipboard(paymentResult.amount, 'amount')}
                        >
                          {copiedField === 'amount' ? '✓ Copied' : '📋 Copy'}
                        </button>
                      </div>
                    </div>

                    {/* Nội dung CK */}
                    <div className="bank-info-row highlight-row description-row">
                      <div className="desc-label-wrap">
                        <span className="info-label">Transfer Note:</span>
                        <span className="desc-warning">⚠️ Must match exactly</span>
                      </div>
                      <div className="info-val-copy">
                        <strong className="description-text">
                          {paymentResult.description || `NAP ${paymentResult.gemAmount} GEMS`}
                        </strong>
                        <button
                          className={`copy-btn ${copiedField === 'desc' ? 'copied' : ''}`}
                          onClick={() => copyToClipboard(paymentResult.description, 'desc')}
                        >
                          {copiedField === 'desc' ? '✓ Copied' : '📋 Copy'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Actions inside Modal */}
                  <div className="modal-actions-wrap">
                    <button
                      className="btn-check-manual"
                      onClick={handleCheckManual}
                      disabled={checkingManual || cancellingOrder}
                    >
                      {checkingManual ? 'Checking...' : '🔄 I Have Transferred'}
                    </button>

                    <button
                      className="btn-cancel-modal-order"
                      onClick={handleCancelOrder}
                      disabled={cancellingOrder || checkingManual}
                    >
                      {cancellingOrder ? 'Cancelling...' : '✕ Cancel Order'}
                    </button>

                    {paymentResult.checkoutUrl && (
                      <a
                        href={paymentResult.checkoutUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-open-payos"
                      >
                        Open PayOS Gateway ↗
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
