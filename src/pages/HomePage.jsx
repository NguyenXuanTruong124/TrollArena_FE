import { Link } from 'react-router-dom'
import Navbar from '@/components/Navbar'
import './HomePage.css'

export default function HomePage() {
  const samplePackages = [
    { id: 'GEM_110', name: 'Túi Gems Vừa', gems: 110, price: '20.000đ', bonus: '+10%' },
    { id: 'GEM_650', name: 'Rương Gems Bạc', gems: 650, price: '100.000đ', bonus: '+30%' },
    { id: 'GEM_4000', name: 'Kho Báu Hoàng Gia', gems: 4000, price: '500.000đ', bonus: '+60%' },
  ]

  return (
    <div className="home-page">
      <Navbar />

      {/* Hero Section */}
      <section className="home-hero">
        <div className="hero-glow-1" />
        <div className="hero-glow-2" />
        <div className="hero-grid" />

        <div className="hero-container">
          <div className="hero-badge">
            <span className="hero-badge-dot" />
            🔥 Phiên Bản Alpha 2026 Đã Mở Cửa!
          </div>

          <h1 className="hero-title">
            ĐẤU TRƯỜNG <span className="gradient-text">TROLL ARENA</span>
            <br />
            CHIẾN TRƯỜNG LẦY LỘI NHẤT VŨ TRỤ
          </h1>

          <p className="hero-description">
            Tựa game MOBA &amp; Đấu trường sinh tử hài hước đỉnh cao! Bón hành đối thủ bằng các chiêu thức độc lạ,
            nạp Gems săn skin thần thoại và quẩy cùng hàng ngàn game thủ ngay hôm nay.
          </p>

          <div className="hero-actions">
            <Link to="/topup" className="hero-btn hero-btn-primary">
              <span className="btn-icon">💎</span>
              <span>Nạp Gems Nhận Bonus +60%</span>
            </Link>
            <a href="#download" className="hero-btn hero-btn-secondary">
              <span className="btn-icon">🎮</span>
              <span>Tải Game Miễn Phí</span>
            </a>
          </div>

          {/* Quick Stats Banner */}
          <div className="hero-stats">
            <div className="stat-card">
              <div className="stat-number">50K+</div>
              <div className="stat-label">Game Thủ Tham Gia</div>
            </div>
            <div className="stat-divider" />
            <div className="stat-card">
              <div className="stat-number">100%</div>
              <div className="stat-label">Giải Trí &amp; Tấu Hài</div>
            </div>
            <div className="stat-divider" />
            <div className="stat-card">
              <div className="stat-number">PayOS</div>
              <div className="stat-label">Nạp Tự Động 10s</div>
            </div>
          </div>
        </div>
      </section>

      {/* Topup Promotion Teaser */}
      <section className="home-section promo-section">
        <div className="section-container">
          <div className="promo-box">
            <div className="promo-content">
              <span className="promo-tag">💎 SỰ KIỆN NẠP GEMS ĐẦU NĂM</span>
              <h2 className="promo-title">Nạp Càng Nhiều — Thưởng Càng Lớn</h2>
              <p className="promo-desc">
                Tỷ lệ cơ bản <strong>1.000 VNĐ = 5 Gems</strong>. Nạp các gói lớn nhận ngay thưởng thêm lên đến <strong>+60% Gems</strong>,
                thanh toán siêu tốc qua VietQR / PayOS tự động 100%!
              </p>

              <div className="sample-packages-row">
                {samplePackages.map((pkg) => (
                  <div key={pkg.id} className="sample-pkg-card">
                    <div className="sample-gems">💎 {pkg.gems} Gems</div>
                    <div className="sample-bonus">Bonus {pkg.bonus}</div>
                    <div className="sample-price">{pkg.price}</div>
                  </div>
                ))}
              </div>

              <div className="promo-btn-wrap">
                <Link to="/topup" className="promo-btn">
                  <span>🚀 Xem Tất Cả Gói &amp; Nạp Ngay</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Download Section */}
      <section id="download" className="home-section download-section">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">TẢI GAME</span>
            <h2 className="section-title">Sẵn Sàng Tham Gia Đấu Trường?</h2>
            <p className="section-subtitle">Tải ngay ứng dụng TrollArena miễn phí và quẩy cùng bạn bè</p>
          </div>

          <div className="download-grid">
            <div className="download-card">
              <div className="dl-icon">💻</div>
              <h3 className="dl-title">Bản Windows PC</h3>
              <p className="dl-desc">Trải nghiệm 120 FPS mượt mà, hỗ trợ bàn phím &amp; chuột hoặc tay cầm.</p>
              <button className="dl-btn" onClick={() => alert('Bản Windows đang được chuẩn bị phát hành')}>
                ⬇️ Tải Cho Windows (EXE)
              </button>
            </div>

            <div className="download-card">
              <div className="dl-icon">📱</div>
              <h3 className="dl-title">Bản Android APK</h3>
              <p className="dl-desc">Chơi mọi lúc mọi nơi trên điện thoại di động với độ trễ cực thấp.</p>
              <button className="dl-btn" onClick={() => alert('Bản Android APK đang được chuẩn bị phát hành')}>
                ⬇️ Tải Android APK
              </button>
            </div>

            <div className="download-card">
              <div className="dl-icon">🌐</div>
              <h3 className="dl-title">Cộng Đồng TrollArena</h3>
              <p className="dl-desc">Tham gia giao lưu, tìm đồng đội đánh rank và nhận giftcode mỗi ngày.</p>
              <a
                href="https://discord.com"
                target="_blank"
                rel="noreferrer"
                className="dl-btn dl-btn-discord"
              >
                💬 Tham Gia Discord
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <div className="footer-container">
          <div className="footer-top">
            <div className="footer-brand">
              <div className="ta-brand-icon">⚔️</div>
              <div>
                <div className="ta-brand-name">TrollArena</div>
                <div className="ta-brand-tag">Online Game 2026</div>
              </div>
            </div>
            <div className="footer-links">
              <Link to="/">Trang Chủ</Link>
              <Link to="/topup">Nạp Gems</Link>
              <Link to="/login">Đăng Nhập</Link>
              <a href="#download">Tải Game</a>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2026 TrollArena. Tất cả quyền được bảo lưu. Dự án Đồ Án Tốt Nghiệp.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
