import { Link } from 'react-router-dom'
import Navbar from '@/components/Navbar'
import './HomePage.css'

export default function HomePage() {
  // Cuộn mượt đến section
  const scrollToSection = (id) => {
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="home-page">
      <Navbar />

      {/* ── Phần 1: Hero Banner ────────────────────────────────── */}
      <section className="home-hero">
        <div className="hero-glow-1" />
        <div className="hero-glow-2" />
        <div className="hero-grid" />

        <div className="hero-container">
          <div className="hero-badge">
            <span className="hero-badge-dot" />
            GAME MULTIPLAYER PC • ĐẤU TRƯỜNG GIÁNG SINH
          </div>

          <h1 className="hero-title">
            TROLL ARENA: <span className="gradient-text">CHRISTMAS LOST GIFTS</span>
          </h1>

          <p className="hero-description">
            Hóa thân thành những chú tuần lộc tinh nghịch của ông già Noel tại Ngôi Làng Băng Giá Thất Lạc.
            Bứt tốc cùng bạn bè, đặt bẫy tinh quái, vượt qua những sự kiện hỗn loạn bất ngờ
            và thu thập trọn bộ quà Giáng sinh.
          </p>

          <div className="hero-actions">
            <Link to="/topup" className="hero-btn hero-btn-primary">
              <span className="btn-icon">💎</span>
              <span>Nạp Gems Ngay</span>
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('gameplay')}
              className="hero-btn hero-btn-secondary"
            >
              <span className="btn-icon">🎮</span>
              <span>Khám Phá Lối Chơi</span>
            </button>
          </div>

          {/* Quick Stats */}
          <div className="hero-stats">
            <div className="stat-card">
              <div className="stat-number">2 - 4</div>
              <div className="stat-label">Người Chơi Realtime</div>
            </div>
            <div className="stat-divider" />
            <div className="stat-card">
              <div className="stat-number">3D Party</div>
              <div className="stat-label">Platformer Đối Kháng</div>
            </div>
            <div className="stat-divider" />
            <div className="stat-card">
              <div className="stat-number">100%</div>
              <div className="stat-label">Kỹ Năng &amp; Tấu Hài</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Phần 2: Cốt Truyện & Bối Cảnh Giới Thiệu ───────────── */}
      <section className="home-section story-section">
        <div className="section-container">
          <div className="story-card">
            <div className="story-badge">❄️ CỐT TRUYỆN TRÒ CHƠI</div>
            <h2 className="story-title">Hành Trình Thu Gom Quà Thất Lạc Tại Làng Băng Giá</h2>
            <p className="story-desc">
              Một cơn bão tuyết bất ngờ cuốn qua cỗ xe trượt của ông già Noel khiến toàn bộ các hộp quà Giáng sinh bị thất lạc và rải rác khắp Ngôi Làng Băng Giá cổ kính.
              Các chú tuần lộc đáng yêu được giao phó nhiệm vụ thu gom lại số quà này. Tuy nhiên, trên đấu trường cạnh tranh khốc liệt, sự tinh quái và những chiếc bẫy tự chế sẽ là vũ khí giúp bạn vượt lên trên đối thủ!
            </p>
            <div className="story-highlights">
              <div className="story-item">
                <span className="story-icon">🎄</span>
                <span>Bối cảnh mùa đông Giáng sinh ngập tràn sắc màu tuyết trắng</span>
              </div>
              <div className="story-item">
                <span className="story-icon">🦌</span>
                <span>Nhân vật tuần lộc 3D ngộ nghĩnh, biểu cảm tấu hài cực mạnh</span>
              </div>
              <div className="story-item">
                <span className="story-icon">⏱️</span>
                <span>Nhịp độ trận đấu nhanh, kịch tính từng giây từ đầu tới cuối</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Phần 3: Giới Thiệu Lối Chơi (Gameplay) ──────────────── */}
      <section id="gameplay" className="home-section gameplay-section">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">ĐIỂM NHẤN CỦA GAME</span>
            <h2 className="section-title">Đấu Trường Giáng Sinh Hỗn Loạn &amp; Đầy Bất Ngờ</h2>
            <p className="section-subtitle">
              Trải nghiệm đối kháng thời gian thực 2–4 người chơi với nhịp độ dồn dập,
              nơi chiến thuật và những pha "troll" quyết định người chiến thắng.
            </p>
          </div>

          <div className="gameplay-grid">
            {/* Thẻ tính năng 1 */}
            <div className="gameplay-card">
              <div className="card-top">
                <div className="card-icon-wrap">
                  <span className="card-icon">🎁</span>
                </div>
                <span className="card-tag">MỤC TIÊU CHÍNH</span>
              </div>
              <h3 className="card-title">Đua Top Thu Thập Quà Tặng</h3>
              <p className="card-desc">
                Không cần combat phức tạp. Tranh tài trực tiếp trên đấu trường tuyết phủ để
                thu gom các hộp quà thất lạc và giành điểm số cao nhất trước khi hết giờ.
              </p>
            </div>

            {/* Thẻ tính năng 2 */}
            <div className="gameplay-card">
              <div className="card-top">
                <div className="card-icon-wrap">
                  <span className="card-icon">🪤</span>
                </div>
                <span className="card-tag">CHIẾN THUẬT</span>
              </div>
              <h3 className="card-title">Cạm Bẫy Môi Trường Chiến Thuật</h3>
              <p className="card-desc">
                Đánh bại đối thủ bằng trí thông minh khi tự tay bố trí các loại bẫy tương tác
                trên bản đồ để làm chậm, phá bĩnh lộ trình và cướp lấy lợi thế.
              </p>
            </div>

            {/* Thẻ tính năng 3 */}
            <div className="gameplay-card">
              <div className="card-top">
                <div className="card-icon-wrap">
                  <span className="card-icon">🎲</span>
                </div>
                <span className="card-tag">BẤT NGỜ</span>
              </div>
              <h3 className="card-title">Sự Kiện Hỗn Loạn &amp; Kỹ Năng Tạm Thời</h3>
              <p className="card-desc">
                Thích nghi nhanh với các sự kiện ngẫu nhiên làm đảo lộn toàn bộ bản đồ và
                tận dụng kỹ năng nhặt được giữa trận để lật ngược tình thế vào phút chót.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Phần 4: Giới Thiệu Cổng Nạp & Chuyển Trang Nạp Gems ──── */}
      <section className="home-section topup-cta-section">
        <div className="section-container">
          <div className="topup-cta-box">
            <div className="cta-left">
              <span className="cta-badge">💎 CỔNG NẠP GEMS CHÍNH THỨC</span>
              <h2 className="cta-title">Nạp Gems Dễ Dàng — Nhận Tiền Tức Thì</h2>
              <p className="cta-desc">
                Hệ thống nạp Gems tự động 24/7 qua cổng VietQR / PayOS, hỗ trợ tất cả ngân hàng và ví điện tử.
                Gems được cộng trực tiếp vào ví nhân vật chỉ sau vài giây giao dịch.
              </p>

              <div className="cta-steps-mini">
                <div className="mini-step">
                  <span className="mini-num">1</span>
                  <span>Nhập tài khoản</span>
                </div>
                <div className="mini-arrow">→</div>
                <div className="mini-step">
                  <span className="mini-num">2</span>
                  <span>Chọn gói nạp</span>
                </div>
                <div className="mini-arrow">→</div>
                <div className="mini-step">
                  <span className="mini-num">3</span>
                  <span>Quét mã QR nhận Gems</span>
                </div>
              </div>

              <div className="cta-btn-wrap">
                <Link to="/topup" className="cta-action-btn">
                  <span>🚀 Đến Trang Nạp Gems Ngay</span>
                  <span className="btn-arrow">→</span>
                </Link>
                <Link to="/login" className="cta-sub-btn">
                  <span>Đăng Nhập Tài Khoản</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Phần 5: Cam Kết An Toàn & Bảo Mật ───────────────────── */}
      <section id="security" className="home-section security-section">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">TIÊU CHUẨN VẬN HÀNH</span>
            <h2 className="section-title">Cam Kết An Toàn &amp; Bảo Mật</h2>
            <p className="section-subtitle">
              Đảm bảo trải nghiệm minh bạch, công bằng và an tâm tuyệt đối cho mọi game thủ.
            </p>
          </div>

          <div className="security-grid">
            {/* Cam kết 1 */}
            <div className="security-card">
              <div className="sec-icon-box">
                <span className="sec-icon">⚡</span>
              </div>
              <h3 className="sec-title">Đồng Bộ Tức Thì</h3>
              <p className="sec-desc">
                Hệ thống Backend đồng bộ thời gian thực, cộng số dư ngay sau khi giao dịch được xác thực thành công.
              </p>
            </div>

            {/* Cam kết 2 */}
            <div className="security-card">
              <div className="sec-icon-box">
                <span className="sec-icon">🛡️</span>
              </div>
              <h3 className="sec-title">Thanh Toán Bảo Mật</h3>
              <p className="sec-desc">
                Quy trình xử lý giao dịch tách biệt hoàn toàn với máy chủ trận đấu, đảm bảo an toàn tuyệt đối cho tài khoản.
              </p>
            </div>

            {/* Cam kết 3 */}
            <div className="security-card">
              <div className="sec-icon-box">
                <span className="sec-icon">⚖️</span>
              </div>
              <h3 className="sec-title">Công Bằng Tuyệt Đối</h3>
              <p className="sec-desc">
                100% thắng bại dựa trên kỹ năng và chiến thuật trên đấu trường — cam kết không Pay-to-Win.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Phần 6: Chân Trang (Footer) ────────────────────────── */}
      <footer className="home-footer">
        <div className="footer-container">
          <div className="footer-top">
            <div className="footer-brand">
              <div className="ta-brand-icon">⚔️</div>
              <div>
                <div className="ta-brand-name">Troll Arena: Christmas Lost Gifts</div>
                <div className="ta-brand-tag">
                  Tựa game platformer đối kháng 3D thời gian thực lấy bối cảnh tại Ngôi Làng Băng Giá Thất Lạc.
                </div>
              </div>
            </div>

            <div className="footer-links">
              <Link to="/">Trang Chủ</Link>
              <Link to="/topup">Nạp Gems</Link>
              <button
                type="button"
                onClick={() => scrollToSection('gameplay')}
                className="footer-link-btn"
              >
                Lối Chơi
              </button>
              <a href="mailto:support@trollarena.com">Hỗ Trợ</a>
            </div>
          </div>

          <div className="footer-bottom">
            <p>
              Phát triển bởi Nhóm GFA26SE109 (Mã dự án: FA26SE071) – Đại học FPT.
            </p>
            <p className="footer-subtext">
              &copy; {new Date().getFullYear()} Troll Arena: Christmas Lost Gifts. Tất cả quyền được bảo lưu.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
