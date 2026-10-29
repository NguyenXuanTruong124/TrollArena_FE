import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import Navbar from '@/components/Navbar'
import paymentService from '@/services/paymentService'
import authService from '@/services/authService'
import './TopupPage.css'

const FALLBACK_PACKAGES = [
  {
    id: 'GEM_50',
    name: 'Túi Gems Nhỏ',
    amountVnd: 10000,
    baseGems: 50,
    bonusGems: 0,
    totalGems: 50,
    bonusPercent: 0,
    description: 'Nạp 10.000đ nhận 50 Gems',
  },
  {
    id: 'GEM_110',
    name: 'Túi Gems Vừa',
    amountVnd: 20000,
    baseGems: 100,
    bonusGems: 10,
    totalGems: 110,
    bonusPercent: 10,
    description: 'Nạp 20.000đ nhận 110 Gems (+10% Bonus)',
    isPopular: true,
  },
  {
    id: 'GEM_300',
    name: 'Rương Gems Đồng',
    amountVnd: 50000,
    baseGems: 250,
    bonusGems: 50,
    totalGems: 300,
    bonusPercent: 20,
    description: 'Nạp 50.000đ nhận 300 Gems (+20% Bonus)',
  },
  {
    id: 'GEM_650',
    name: 'Rương Gems Bạc',
    amountVnd: 100000,
    baseGems: 500,
    bonusGems: 150,
    totalGems: 650,
    bonusPercent: 30,
    description: 'Nạp 100.000đ nhận 650 Gems (+30% Bonus)',
    isPopular: true,
  },
  {
    id: 'GEM_1400',
    name: 'Rương Gems Vàng',
    amountVnd: 200000,
    baseGems: 1000,
    bonusGems: 400,
    totalGems: 1400,
    bonusPercent: 40,
    description: 'Nạp 200.000đ nhận 1400 Gems (+40% Bonus)',
  },
  {
    id: 'GEM_4000',
    name: 'Kho Báu Gems Hoàng Gia',
    amountVnd: 500000,
    baseGems: 2500,
    bonusGems: 1500,
    totalGems: 4000,
    bonusPercent: 60,
    description: 'Nạp 500.000đ nhận 4000 Gems (+60% SIÊU KHUYẾN MÃI)',
  },
]

export default function TopupPage() {
  const navigate = useNavigate()
  const location = useLocation()

  const [packages, setPackages] = useState(FALLBACK_PACKAGES)
  const [conversionRateText, setConversionRateText] = useState(
    'Tỷ lệ cơ bản: 1.000 VNĐ = 5 Gems (Nạp càng nhiều thưởng càng cao)'
  )
  const [selectedPackage, setSelectedPackage] = useState(FALLBACK_PACKAGES[1]) // Default package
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
    const updateUser = () => {
      const u = authService.getCurrentUser()
      setCurrentUser(u)
      if (u) {
        authService.getProfile().then((fresh) => {
          if (fresh) setCurrentUser(fresh)
        }).catch(() => {})
      }
    }
    updateUser()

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
          if (Array.isArray(list) && list.length > 0) {
            setPackages(list)
            if (location.state?.selectedPackageId) {
              const matched = list.find((p) => p.id === location.state.selectedPackageId)
              if (matched) setSelectedPackage(matched)
            } else {
              const defaultPkg = list.find((p) => p.isPopular) || list[0]
              setSelectedPackage(defaultPkg)
            }
          }
          if (res.conversionRateText) {
            setConversionRateText(res.conversionRateText)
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
        setCountdown(600) // Reset 10 phút
        setIsPaidSuccess(false)
      } else {
        throw new Error(res?.message || 'Không nhận được dữ liệu thanh toán từ cổng PayOS.')
      }
    } catch (err) {
      console.error('Payment initiation error:', err)
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Khởi tạo thanh toán thất bại. Vui lòng thử lại.'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // Sao chép văn bản
  const copyToClipboard = (text, fieldName) => {
    if (!text) return
    navigator.clipboard.writeText(String(text))
    setCopiedField(fieldName)
    setTimeout(() => setCopiedField(null), 2000)
  }

  // Kiểm tra thủ công khi người dùng bấm nút "Tôi Đã Chuyển Khoản"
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

  // Hủy đơn nạp tiền
  const handleCancelOrder = async () => {
    if (!paymentResult?.orderCode) {
      setPaymentResult(null)
      return
    }

    if (window.confirm(`Bạn có chắc chắn muốn hủy đơn nạp #${paymentResult.orderCode} không?`)) {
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
            <span>CỔNG NẠP GEMS CHÍNH THỨC</span>
          </div>
          <h1 className="topup-title">Nạp Gems TrollArena</h1>
          <p className="topup-subtitle">{conversionRateText}</p>
        </div>

        {/* User Auth & Balance Bar */}
        <div className="topup-user-bar">
          <div className="user-bar-left">
            <span className="user-icon">👤</span>
            <div>
              <div className="user-label">Tài khoản nhận Gems:</div>
              <div className="user-val">
                {isAuthenticated ? (
                  <>
                    <strong className="user-highlight">{currentUser?.username}</strong>
                    {currentUser?.role && <span className="user-badge">{currentUser.role}</span>}
                  </>
                ) : (
                  <span className="user-guest">Chưa đăng nhập (Vui lòng đăng nhập trước khi thanh toán)</span>
                )}
              </div>
            </div>
          </div>

          {/* User Balance Display */}
          {isAuthenticated && (
            <div className="user-bar-balances">
              <div className="balance-item balance-gems">
                <span className="bal-label">Số dư Gems:</span>
                <strong className="bal-val">💎 {userGems.toLocaleString()}</strong>
              </div>
              {userCoins > 0 && (
                <div className="balance-item balance-coins">
                  <span className="bal-label">Số dư Vàng:</span>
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
                🔑 Đăng Nhập Ngay
              </Link>
            ) : (
              <div className="user-bar-actions">
                <Link to="/payment/history" className="topup-history-link-btn" title="Xem lịch sử giao dịch">
                  📜 Lịch Sử Nạp
                </Link>
                <div className="auth-confirmed">
                  <span className="confirmed-dot" />
                  Đã kết nối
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
              <span>1</span> Chọn Gói Gems
            </h2>

            {loading ? (
              <div className="packages-loading">
                <div className="loading-spinner" />
                <span>Đang tải danh sách gói nạp...</span>
              </div>
            ) : (
              <div className="packages-grid">
                {packages.map((pkg) => {
                  const isSelected = selectedPackage?.id === pkg.id
                  return (
                    <div
                      key={pkg.id}
                      className={`package-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => setSelectedPackage(pkg)}
                    >
                      {pkg.bonusPercent > 0 && (
                        <div className="card-bonus-tag">+{pkg.bonusPercent}% BONUS</div>
                      )}

                      <div className="pkg-icon-wrap">
                        <span className="pkg-icon">
                          {pkg.totalGems >= 4000 ? '👑' : pkg.totalGems >= 1000 ? '🏆' : pkg.totalGems >= 300 ? '📦' : '💎'}
                        </span>
                      </div>

                      <div className="pkg-name">{pkg.name}</div>

                      <div className="pkg-gems-total">
                        <span className="gem-number">{pkg.totalGems.toLocaleString()}</span>
                        <span className="gem-text">GEMS</span>
                      </div>

                      {pkg.bonusGems > 0 && (
                        <div className="pkg-breakdown">
                          Gốc: {pkg.baseGems} + Thưởng: <strong>+{pkg.bonusGems} Gems</strong>
                        </div>
                      )}

                      <div className="pkg-price">{formatVND(pkg.amountVnd)}</div>

                      <div className="pkg-select-indicator">
                        {isSelected ? '✓ Đã Chọn' : 'Chọn Gói'}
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
                <span>2</span> Chi Tiết Thanh Toán
              </h2>

              {selectedPackage ? (
                <div className="summary-body">
                  <div className="summary-row">
                    <span className="summary-label">Gói đã chọn:</span>
                    <span className="summary-val highlight">{selectedPackage.name}</span>
                  </div>

                  {isAuthenticated && (
                    <div className="summary-row">
                      <span className="summary-label">Số Gems hiện có:</span>
                      <span className="summary-val current-gems-val">
                        💎 {userGems.toLocaleString()} Gems
                      </span>
                    </div>
                  )}

                  <div className="summary-row">
                    <span className="summary-label">Gems nhận được:</span>
                    <span className="summary-val gems-val">
                      +{selectedPackage.totalGems.toLocaleString()} Gems
                    </span>
                  </div>

                  {selectedPackage.bonusGems > 0 && (
                    <div className="summary-row bonus-row">
                      <span className="summary-label">Khuyến mãi thêm:</span>
                      <span className="summary-val bonus-val">
                        +{selectedPackage.bonusGems} Gems ({selectedPackage.bonusPercent}%)
                      </span>
                    </div>
                  )}

                  {isAuthenticated && (
                    <div className="summary-row after-topup-row">
                      <span className="summary-label">Tổng Gems sau nạp:</span>
                      <span className="summary-val after-topup-val">
                        💎 {(userGems + selectedPackage.totalGems).toLocaleString()} Gems
                      </span>
                    </div>
                  )}

                  <div className="summary-row">
                    <span className="summary-label">Phương thức:</span>
                    <span className="summary-val payos-val">
                      ⚡ Quét Mã VietQR Trực Tiếp
                    </span>
                  </div>

                  <div className="summary-divider" />

                  <div className="summary-row total-row">
                    <span className="summary-label">Tổng thanh toán:</span>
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
                            <span>Đang tạo mã VietQR...</span>
                          </>
                        ) : (
                          <>
                            <span>⚡</span>
                            <span>HIỂN THỊ MÃ QR THANH TOÁN</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        className="btn-login-first"
                        onClick={handleCheckout}
                      >
                        <span>🔑</span>
                        <span>ĐĂNG NHẬP ĐỂ THANH TOÁN</span>
                      </button>
                    )}
                  </div>

                  <p className="summary-security-note">
                    🔒 Mã VietQR và thông tin chuyển khoản sẽ hiển thị trực tiếp ngay trên trang này. Bạn chỉ cần mở app Ngân hàng quét mã và Gems sẽ cộng tự động.
                  </p>
                </div>
              ) : (
                <p className="no-pkg-selected">Vui lòng chọn 1 gói Gems bên trái</p>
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
                <span className="qr-order-id">Đơn #{paymentResult.orderCode}</span>
              </div>
              <div className="modal-header-right">
                <span className={`qr-timer ${countdown < 60 ? 'timer-urgent' : ''}`}>
                  ⏳ {formatTime(countdown)}
                </span>
                <button
                  className="qr-close-btn"
                  onClick={handleCancelOrder}
                  disabled={cancellingOrder}
                  aria-label="Đóng hoặc hủy giao dịch"
                  title="Đóng / Hủy đơn giao dịch"
                >
                  ✕
                </button>
              </div>
            </div>

            {isPaidSuccess ? (
              /* Success View */
              <div className="qr-success-view">
                <div className="success-icon-bounce">🎉</div>
                <h3 className="success-title">Nạp Gems Thành Công!</h3>
                <p className="success-subtitle">
                  Hệ thống đã ghi nhận thanh toán và cộng <strong>+{paymentResult.gemAmount} Gems</strong> vào tài khoản <strong>{currentUser?.username}</strong>.
                </p>
                <div className="success-balance-card">
                  <span>Số dư Gems mới:</span>
                  <strong>💎 {userGems.toLocaleString()} Gems</strong>
                </div>
                <button
                  className="btn-finish"
                  onClick={() => setPaymentResult(null)}
                >
                  ✓ Hoàn Tất &amp; Tiếp Tục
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
                      <span>📱 Mở App Ngân Hàng / Ví để quét mã</span>
                    </div>
                  </div>

                  <div className="qr-status-live">
                    <span className="status-pulse-dot" />
                    <span>Đang chờ chuyển khoản tự động...</span>
                  </div>
                </div>

                {/* Right Side: Bank Transfer Info */}
                <div className="qr-info-column">
                  <h3 className="info-column-title">Thông Tin Chuyển Khoản Thủ Công</h3>
                  <p className="info-column-desc">
                    Quét mã QR bên cạnh hoặc chuyển khoản theo đúng thông tin dưới đây:
                  </p>

                  <div className="bank-info-table">
                    {/* Ngân hàng */}
                    <div className="bank-info-row">
                      <span className="info-label">Ngân hàng:</span>
                      <span className="info-val">
                        <strong>MBBank (Ngân Hàng Quân Đội)</strong>
                      </span>
                    </div>

                    {/* Chủ tài khoản */}
                    <div className="bank-info-row">
                      <span className="info-label">Chủ tài khoản:</span>
                      <span className="info-val font-bold">
                        {paymentResult.accountName || 'CAO THIEN PHUC'}
                      </span>
                    </div>

                    {/* Số tài khoản */}
                    <div className="bank-info-row highlight-row">
                      <span className="info-label">Số tài khoản:</span>
                      <div className="info-val-copy">
                        <strong className="account-number-text">
                          {paymentResult.accountNumber || 'VQRQAMCAP8240'}
                        </strong>
                        <button
                          className={`copy-btn ${copiedField === 'acc' ? 'copied' : ''}`}
                          onClick={() => copyToClipboard(paymentResult.accountNumber, 'acc')}
                        >
                          {copiedField === 'acc' ? '✓ Đã chép' : '📋 Sao chép'}
                        </button>
                      </div>
                    </div>

                    {/* Số tiền */}
                    <div className="bank-info-row highlight-row">
                      <span className="info-label">Số tiền:</span>
                      <div className="info-val-copy">
                        <strong className="amount-text">{formatVND(paymentResult.amount)}</strong>
                        <button
                          className={`copy-btn ${copiedField === 'amount' ? 'copied' : ''}`}
                          onClick={() => copyToClipboard(paymentResult.amount, 'amount')}
                        >
                          {copiedField === 'amount' ? '✓ Đã chép' : '📋 Sao chép'}
                        </button>
                      </div>
                    </div>

                    {/* Nội dung CK */}
                    <div className="bank-info-row highlight-row description-row">
                      <div className="desc-label-wrap">
                        <span className="info-label">Nội dung CK:</span>
                        <span className="desc-warning">⚠️ Phải ghi chính xác</span>
                      </div>
                      <div className="info-val-copy">
                        <strong className="description-text">
                          {paymentResult.description || `NAP ${paymentResult.gemAmount} GEMS`}
                        </strong>
                        <button
                          className={`copy-btn ${copiedField === 'desc' ? 'copied' : ''}`}
                          onClick={() => copyToClipboard(paymentResult.description, 'desc')}
                        >
                          {copiedField === 'desc' ? '✓ Đã chép' : '📋 Sao chép'}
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
                      {checkingManual ? 'Đang kiểm tra...' : '🔄 Tôi Đã Chuyển Khoản'}
                    </button>

                    <button
                      className="btn-cancel-modal-order"
                      onClick={handleCancelOrder}
                      disabled={cancellingOrder || checkingManual}
                    >
                      {cancellingOrder ? 'Đang hủy...' : '✕ Hủy Đơn Nạp'}
                    </button>

                    {paymentResult.checkoutUrl && (
                      <a
                        href={paymentResult.checkoutUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-open-payos"
                      >
                        Mở Cổng PayOS ↗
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
