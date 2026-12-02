import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '@/components/Navbar'
import appVersionService from '@/services/appVersionService'
import './HomePage.css'

const getSafeExternalUrl = (rawUrl) => {
  if (typeof rawUrl !== 'string') return ''
  const trimmed = rawUrl.trim()
  if (!/^https?:\/\//i.test(trimmed)) return ''
  return trimmed
}

export default function HomePage() {
  const [activeArsenalTab, setActiveArsenalTab] = useState('all') // 'all' | 'traps' | 'weapons'
  const [activeMapTab, setActiveMapTab] = useState('frozen') // 'frozen' | 'lava'
  const [clientRelease, setClientRelease] = useState(null)
  const [isLoadingRelease, setIsLoadingRelease] = useState(true)

  useEffect(() => {
    let isMounted = true

    const fetchLatestClientRelease = async () => {
      try {
        const res = await appVersionService.checkUpdate({
          component: 'client',
          platform: 'windows',
        })
        if (!isMounted) return

        const safeUrl = getSafeExternalUrl(res?.downloadUrl)
        if (safeUrl) {
          setClientRelease({
            version: res?.latestVersion || '',
            downloadUrl: safeUrl,
            releaseNotes: res?.releaseNotes?.trim() || '',
          })
        } else {
          setClientRelease(null)
        }
      } catch {
        if (isMounted) {
          setClientRelease(null)
        }
      } finally {
        if (isMounted) {
          setIsLoadingRelease(false)
        }
      }
    }

    fetchLatestClientRelease()
    return () => {
      isMounted = false
    }
  }, [])

  const scrollToSection = (id) => {
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  // Arsenal Data
  const traps = [
    {
      id: 'snow-trap',
      name: 'Snow Trap',
      category: 'Trap',
      color: '#38bdf8',
      desc: 'Placed secretly on the ground; opponents who step on it become stunned and suffer burst damage.',
      badge: 'Ground Hazard',
    },
    {
      id: 'banana-peel',
      name: 'Banana Peel',
      category: 'Trap',
      color: '#facc15',
      desc: 'Placed on a path; causes trailing opponents to slip, fall, and lose their momentum and balance.',
      badge: 'Slippery Trap',
    },
  ]

  const weapons = [
    {
      id: 'ice-gun',
      name: 'Ice Gun',
      category: 'Weapon',
      color: '#06b6d4',
      desc: 'Fires ice projectiles that create frosty barriers, deal damage, and slow down opponents.',
      badge: 'Crowd Control',
    },
    {
      id: 'flamethrower',
      name: 'Flamethrower',
      category: 'Weapon',
      color: '#f97316',
      desc: 'Emits a wide-range flame cone that burns opponents over time and continuously drains their HP.',
      badge: 'Area Damage',
    },
    {
      id: 'christmas-bomb',
      name: 'Christmas Bomb',
      category: 'Weapon',
      color: '#ef4444',
      desc: 'Thrown to create a large-scale festive explosion that blasts and hinders nearby opponents.',
      badge: 'Burst Explosive',
    },
    {
      id: 'boxing-glove',
      name: 'Boxing Glove',
      category: 'Weapon',
      color: '#ec4899',
      desc: 'A spring-loaded melee punch that knocks opponents backward across the map.',
      badge: 'Melee Knockback',
    },
    {
      id: 'thunder',
      name: 'Thunder Strike',
      category: 'Tool',
      color: '#eab308',
      desc: 'Summons a lightning strike that hits all players across the entire map, causing them to lose HP.',
      badge: 'Global Attack',
    },
    {
      id: 'magnet',
      name: 'Gift Magnet',
      category: 'Tool',
      color: '#a855f7',
      desc: 'Generates a magnetic field attracting all nearby scattered gifts straight into your inventory from afar.',
      badge: 'Utility Pull',
    },
    {
      id: 'speed-up',
      name: 'Speed Up',
      category: 'Tool',
      color: '#10b981',
      desc: 'Provides a temporary surge in movement and sprinting speed to outrun pursuers.',
      badge: 'Mobility Buff',
    },
    {
      id: 'shield',
      name: 'Protective Shield',
      category: 'Tool',
      color: '#6366f1',
      desc: 'Deploys an invulnerability barrier shielding you from incoming hostile attacks and traps.',
      badge: 'Defense Barrier',
    },
  ]

  const displayedArsenal =
    activeArsenalTab === 'traps'
      ? traps
      : activeArsenalTab === 'weapons'
      ? weapons
      : [...traps, ...weapons]

  return (
    <div className="home-page">
      <Navbar />

      {/* ─────────────────────────────────────────────────────────────
          1. Hero Section (Priority 1 – Mandatory)
      ───────────────────────────────────────────────────────────── */}
      <section className="home-hero">
        <div className="hero-glow-1" />
        <div className="hero-glow-2" />
        <div className="hero-glow-3" />
        <div className="hero-grid" />

        <div className="hero-container">
          <div className="hero-badge">
            <span className="hero-badge-dot" />
            <span>PC MULTIPLAYER 3D PLATFORMER • CHRISTMAS BATTLE ARENA</span>
          </div>

          <h1 className="hero-title">
            TROLL ARENA: <span className="gradient-text">CHRISTMAS LOST GIFTS</span>
          </h1>

          <p className="hero-subtitle-tag">Christmas Lost Gifts</p>

          <p className="hero-description">
            A chaotic and humorous 3D platformer race where reindeer scramble to rescue lost Christmas gifts.
            Dash across icy terrains, outsmart rivals with devious traps, and deliver your haul before the clock strikes zero!
          </p>

          <div className="hero-actions">
            <a href="#download" className="hero-btn hero-btn-download">
              <span className="btn-icon">💻</span>
              <span>Download Game for PC</span>
            </a>
            <Link to="/topup" className="hero-btn hero-btn-primary">
              <span className="btn-icon">💎</span>
              <span>Top-Up Gems</span>
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('gameplay')}
              className="hero-btn hero-btn-secondary"
            >
              <span className="btn-icon">🎮</span>
              <span>Explore Gameplay</span>
            </button>
          </div>

          {/* Quick Specifications Pill Bar */}
          <div className="hero-stats">
            <div className="stat-card">
              <div className="stat-number">2 – 4</div>
              <div className="stat-label">Online Players</div>
            </div>
            <div className="stat-divider" />
            <div className="stat-card">
              <div className="stat-number">3D Party</div>
              <div className="stat-label">Trap Platformer</div>
            </div>
            <div className="stat-divider" />
            <div className="stat-card">
              <div className="stat-number">~12 Mins</div>
              <div className="stat-label">Match Duration</div>
            </div>
            <div className="stat-divider" />
            <div className="stat-card">
              <div className="stat-number">Free-to-Play</div>
              <div className="stat-label">100% Non-Pay-to-Win</div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          2. About the Game (Priority 2 – Mandatory)
      ───────────────────────────────────────────────────────────── */}
      <section id="about" className="home-section about-section">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">OVERVIEW &amp; STORY</span>
            <h2 className="section-title">About Troll Arena</h2>
            <p className="section-subtitle">
              Step into the snowy boots of Santa’s competitive reindeer on an unforgettable holiday mission!
            </p>
          </div>

          <div className="about-grid">
            {/* Story Card */}
            <div className="story-card">
              <div className="story-badge">❄️ STORY &amp; SETTING</div>
              <h3 className="story-title">The Blizzard on Christmas Eve</h3>
              <p className="story-desc">
                On Christmas Eve, an unexpected blizzard causes Santa’s sleigh to malfunction high above the clouds,
                scattering Christmas presents all across the frost-covered <strong>"Frozen Lost Village."</strong>
              </p>
              <p className="story-desc">
                Players take on the roles of Santa’s reindeer, competing in a chaotic, laughter-filled race to recover the lost presents.
                Your core objective is clear: explore the map, collect lost gifts, and safely transport them back to Santa’s Base
                to score maximum points before time expires.
              </p>

              <div className="story-highlights">
                <div className="story-item">
                  <span className="story-icon">🎄</span>
                  <div>
                    <strong>Festive 3D Cartoon World</strong>
                    <p>Charming snow-draped landscapes with stylized low-poly graphics.</p>
                  </div>
                </div>
                <div className="story-item">
                  <span className="story-icon">🦌</span>
                  <div>
                    <strong>Hilarious Reindeer Cast</strong>
                    <p>Expressive character animations, funny physics, and comical slips.</p>
                  </div>
                </div>
                <div className="story-item">
                  <span className="story-icon">🎯</span>
                  <div>
                    <strong>Objective-Driven Racing</strong>
                    <p>Balance gift hoarding against movement speed to secure victory.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Game Specifications Matrix */}
            <div className="specs-card">
              <div className="specs-header">
                <span className="specs-badge">⚙️ GAME SPECIFICATIONS</span>
                <h3 className="specs-title">Technical &amp; Design Sheet</h3>
              </div>

              <div className="specs-list">
                <div className="spec-row">
                  <span className="spec-key">Genre</span>
                  <span className="spec-val">Party Game / Multiplayer 3D Platformer / Trap Adventure</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Perspective</span>
                  <span className="spec-val">Third-Person Perspective (TPS) with 3D Cartoon Visuals</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Platform</span>
                  <span className="spec-val">PC (Keyboard &amp; Mouse Controls)</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Player Count</span>
                  <span className="spec-val">2 – 4 Players in Real-Time Online Matches</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Match Duration</span>
                  <span className="spec-val">Fast-paced, approximately 12 minutes per round</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Target Audience</span>
                  <span className="spec-val">Ages 13+ (Family-friendly, comical competition, no violence)</span>
                </div>
                <div className="spec-row highlight-row">
                  <span className="spec-key">Business Model</span>
                  <span className="spec-val">Free-to-Play • Optional Cosmetic IAP • Strictly Non-Pay-to-Win</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. Gameplay Features (Priority 3 – Mandatory)
      ───────────────────────────────────────────────────────────── */}
      <section id="gameplay" className="home-section gameplay-section">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">CORE GAMEPLAY</span>
            <h2 className="section-title">Exciting Modes &amp; Dynamic Mechanics</h2>
            <p className="section-subtitle">
              Every round offers a unique blend of strategic gift delivery, stamina management, and chaotic trolling!
            </p>
          </div>

          {/* Game Modes */}
          <div className="modes-grid">
            <div className="mode-card ffa-mode">
              <div className="mode-header">
                <span className="mode-icon">👑</span>
                <span className="mode-tag">SOLO SHOWDOWN</span>
              </div>
              <h3 className="mode-title">Free-for-All (FFA)</h3>
              <p className="mode-desc">
                2 to 4 players compete individually with no allies in sight. Participants are free to scout gifts,
                set lethal traps, and ambush opponents in a relentless sprint for the crown.
              </p>
              <ul className="mode-points">
                <li>• Pure individual skill &amp; route planning</li>
                <li>• Everyone is your rival — trap anyone who gets close</li>
                <li>• Solo leaderboard reward bonuses</li>
              </ul>
            </div>

            <div className="mode-card team-mode">
              <div className="mode-header">
                <span className="mode-icon">🤝</span>
                <span className="mode-tag">COOPERATIVE COMPETITION</span>
              </div>
              <h3 className="mode-title">Team Battle (2v2)</h3>
              <p className="mode-desc">
                4 players divided into 2 balanced teams. Teammates coordinate gift delivery routes,
                cover each other against incoming traps, and pool their points together for victory.
              </p>
              <ul className="mode-points">
                <li>• High synergy: One player can escort while the other carries</li>
                <li>• Coordinated trap chokepoints against rival pairs</li>
                <li>• Shared team score and collaborative strategy</li>
              </ul>
            </div>
          </div>

          {/* Core Mechanics */}
          <div className="mechanics-wrap">
            <h3 className="sub-heading">Key Core Mechanics</h3>
            <div className="mechanics-grid">
              <div className="mechanic-card">
                <div className="mech-icon-box" style={{ background: 'rgba(236, 72, 153, 0.15)', borderColor: '#ec4899' }}>
                  <span>🎒</span>
                </div>
                <h4 className="mech-title">Stamina &amp; Gift Weight System</h4>
                <p className="mech-desc">
                  You can carry up to <strong>6 gifts</strong> at once. However, more gifts add weight: reducing your run speed
                  and slowing down stamina regeneration. Sprinting with <strong>Shift</strong> consumes stamina—hoard at your own risk!
                </p>
              </div>

              <div className="mechanic-card">
                <div className="mech-icon-box" style={{ background: 'rgba(250, 204, 21, 0.15)', borderColor: '#facc15' }}>
                  <span>✨</span>
                </div>
                <h4 className="mech-title">Gift Combo Bonus</h4>
                <p className="mech-desc">
                  Delivering specific combinations of matching gift box types to the Santa Base triggers
                  lucrative combo multiplier points, rewarding organized collectors over random rushers.
                </p>
              </div>

              <div className="mechanic-card">
                <div className="mech-icon-box" style={{ background: 'rgba(56, 189, 248, 0.15)', borderColor: '#38bdf8' }}>
                  <span>⏱️</span>
                </div>
                <h4 className="mech-title">5-Second Respawn System</h4>
                <p className="mech-desc">
                  Knocked out by a trap or an opponent's ice gun? Don't despair! Players automatically
                  respawn after just <strong>5 seconds</strong> at designated safe spawn zones to dive straight back into the match.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. Maps (Priority 4 – Highly Recommended)
      ───────────────────────────────────────────────────────────── */}
      <section id="maps" className="home-section maps-section">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">BATTLEGROUNDS</span>
            <h2 className="section-title">Explore the Immersive Maps</h2>
            <p className="section-subtitle">
              Navigate icy slopes, frozen lakes, and scorching volcanic valleys filled with interactive hazards.
            </p>
          </div>

          {/* Map Tabs */}
          <div className="map-tabs">
            <button
              type="button"
              className={`map-tab-btn ${activeMapTab === 'frozen' ? 'active' : ''}`}
              onClick={() => setActiveMapTab('frozen')}
            >
              🏔️ Main Map: Frozen Lost Village
            </button>
            <button
              type="button"
              className={`map-tab-btn ${activeMapTab === 'lava' ? 'active' : ''}`}
              onClick={() => setActiveMapTab('lava')}
            >
              🌋 Sub-Map: Lava Lost Village
            </button>
          </div>

          {/* Main Map View */}
          {activeMapTab === 'frozen' ? (
            <div className="map-detail-card">
              <div className="map-banner frozen-banner">
                <div className="map-banner-overlay">
                  <span className="map-badge">PRIMARY MAP</span>
                  <h3 className="map-name">Frozen Lost Village</h3>
                  <p className="map-description">
                    Set in a frost-covered, snowy Christmas village, this expansive arena is partitioned into 4 distinct terrain areas,
                    each requiring specialized movement and tactical positioning:
                  </p>
                </div>
              </div>

              <div className="zones-grid">
                <div className="zone-card">
                  <div className="zone-icon">🏘️</div>
                  <h4 className="zone-name">1. Lost Village</h4>
                  <p className="zone-desc">
                    The central, ancient village area filled with rustic wooden huts, fences, and narrow alleyways ideal for surprise traps.
                  </p>
                </div>

                <div className="zone-card">
                  <div className="zone-icon">🧊</div>
                  <h4 className="zone-name">2. Frozen Lake</h4>
                  <p className="zone-desc">
                    A slippery sheet of thick ice where physics get slippery! Players slide with inertia, making sharp turns difficult.
                  </p>
                </div>

                <div className="zone-card">
                  <div className="zone-icon">🏔️</div>
                  <h4 className="zone-name">3. Snow Mountain</h4>
                  <p className="zone-desc">
                    A rugged, mountainous snowy region with steep slopes, high drop-offs, and elevated vantage points for sniping weapons.
                  </p>
                </div>

                <div className="zone-card">
                  <div className="zone-icon">🎅</div>
                  <h4 className="zone-name">4. Santa Workshop</h4>
                  <p className="zone-desc">
                    The cozy factory housing Santa Claus’s gift workshop, featuring moving platforms and the central Santa Base delivery point.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="map-detail-card">
              <div className="map-banner lava-banner">
                <div className="map-banner-overlay">
                  <span className="map-badge lava-badge">EXPANSION MAP • UPCOMING</span>
                  <h3 className="map-name">Lava Lost Village</h3>
                  <p className="map-description">
                    A volcanic setting surrounded by bubbling lava and fiery crags. Dangerous molten rivers and crumbling stone bridges
                    threaten any reindeer careless with their footing.
                  </p>
                </div>
              </div>

              <div className="lava-preview-box">
                <div className="lava-preview-info">
                  <span className="lava-icon">🔥</span>
                  <div>
                    <h4>Extreme Environmental Hazards</h4>
                    <p>
                      Unlike the slippery ice of the frozen village, falling into lava results in immediate respawn and dropped gifts.
                      Zone divisions and lava geyser triggers will be unlocked in upcoming seasonal updates!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          5. Traps and Weapons (Priority 5 – Recommended)
      ───────────────────────────────────────────────────────────── */}
      <section id="arsenal" className="home-section arsenal-section">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">TACTICAL ARSENAL</span>
            <h2 className="section-title">Devious Traps &amp; Potent Tools</h2>
            <p className="section-subtitle">
              Equip up to <strong>2 items/tools simultaneously</strong> in your slots (triggered using <strong>Q</strong> and <strong>E</strong> keys)
              to control the arena, sabotage rivals, and secure precious gifts.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="arsenal-filter">
            <button
              type="button"
              className={`filter-btn ${activeArsenalTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveArsenalTab('all')}
            >
              All Items ({traps.length + weapons.length})
            </button>
            <button
              type="button"
              className={`filter-btn ${activeArsenalTab === 'traps' ? 'active' : ''}`}
              onClick={() => setActiveArsenalTab('traps')}
            >
              Traps ({traps.length})
            </button>
            <button
              type="button"
              className={`filter-btn ${activeArsenalTab === 'weapons' ? 'active' : ''}`}
              onClick={() => setActiveArsenalTab('weapons')}
            >
              Weapons &amp; Tools ({weapons.length})
            </button>
          </div>

          {/* Arsenal Cards Grid */}
          <div className="arsenal-grid">
            {displayedArsenal.map((item) => (
              <div
                key={item.id}
                className="arsenal-card"
                style={{ '--item-accent': item.color }}
              >
                <div className="arsenal-card-top">
                  <h3 className="item-title">{item.name}</h3>
                  <span
                    className="item-badge"
                    style={{
                      color: item.color,
                      background: `${item.color}18`,
                      borderColor: `${item.color}40`,
                    }}
                  >
                    {item.badge}
                  </span>
                </div>
                <span className="item-category-label">{item.category} • Press Q or E</span>
                <p className="item-desc">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          IMAGE RECREATION: Official Gems Top-Up Banner (Translated to English)
      ───────────────────────────────────────────────────────────── */}
      <section className="home-section topup-cta-section">
        <div className="section-container">
          <div className="topup-cta-box">
            <div className="cta-left">
              <span className="cta-badge">💎 OFFICIAL GEMS TOP-UP PORTAL</span>
              <h2 className="cta-title">Easy Gems Top-Up — Instant Delivery</h2>
              <p className="cta-desc">
                24/7 automated Gems top-up system via VietQR / PayOS, supporting all domestic banks and e-wallets.
                Gems are credited directly to your character's in-game wallet within seconds of completed transaction.
              </p>

              {/* 3 Steps matching the image */}
              <div className="cta-steps-mini">
                <div className="mini-step">
                  <span className="mini-num">1</span>
                  <span>Enter Account</span>
                </div>
                <div className="mini-arrow">→</div>
                <div className="mini-step">
                  <span className="mini-num">2</span>
                  <span>Select Package</span>
                </div>
                <div className="mini-arrow">→</div>
                <div className="mini-step">
                  <span className="mini-num">3</span>
                  <span>Scan QR &amp; Receive Gems</span>
                </div>
              </div>

              {/* CTA Action Buttons matching the image */}
              <div className="cta-btn-wrap">
                <Link to="/topup" className="cta-action-btn">
                  <span>🚀 Top Up Gems Now</span>
                  <span className="btn-arrow">→</span>
                </Link>
                <Link to="/login" className="cta-sub-btn">
                  <span>Login Account</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          6. How to Play + Controls & Match Loop (Priority 6 – Mandatory)
      ───────────────────────────────────────────────────────────── */}
      <section id="how-to-play" className="home-section controls-section">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">QUICK GUIDE</span>
            <h2 className="section-title">How to Play: Controls &amp; Match Loop</h2>
            <p className="section-subtitle">
              Master the intuitive PC controls and understand the 5-step loop to secure the championship.
            </p>
          </div>

          <div className="controls-grid">
            {/* Keyboard / Controls Card */}
            <div className="controls-card">
              <h3 className="controls-card-title">⌨️ PC Controls (Keyboard &amp; Mouse)</h3>
              <div className="keys-list">
                <div className="key-item">
                  <div className="key-cap-group">
                    <span className="key-cap">W</span>
                    <span className="key-cap">A</span>
                    <span className="key-cap">S</span>
                    <span className="key-cap">D</span>
                  </div>
                  <span className="key-action">Move Character</span>
                </div>

                <div className="key-item">
                  <span className="key-cap space-cap">Space</span>
                  <span className="key-action">Jump &amp; Vault Obstacles</span>
                </div>

                <div className="key-item">
                  <span className="key-cap shift-cap">Shift</span>
                  <span className="key-action">Sprint (Consumes Stamina)</span>
                </div>

                <div className="key-item">
                  <span className="key-cap">F</span>
                  <span className="key-action">Interact / Pick Up Gifts</span>
                </div>

                <div className="key-item">
                  <div className="key-cap-group">
                    <span className="key-cap">Q</span>
                    <span className="key-cap">E</span>
                  </div>
                  <span className="key-action">Use Weapons / Traps (Slot 1 &amp; 2)</span>
                </div>

                <div className="key-item">
                  <span className="key-cap mouse-cap">🖱️ Mouse</span>
                  <span className="key-action">Rotate TPS Camera &amp; Aim</span>
                </div>
              </div>
            </div>

            {/* Match Loop: 5 Basic Steps */}
            <div className="loop-card">
              <h3 className="controls-card-title">🔄 Match Loop (5 Basic Steps)</h3>
              <div className="loop-steps">
                <div className="loop-step">
                  <div className="loop-num">1</div>
                  <div className="loop-content">
                    <h4>Enter Lobby</h4>
                    <p>Select your game mode (FFA or 2v2) and prepare your festive reindeer outfit.</p>
                  </div>
                </div>

                <div className="loop-step">
                  <div className="loop-num">2</div>
                  <div className="loop-content">
                    <h4>Explore</h4>
                    <p>Sprint through the Frozen Lost Village to scout for lost presents and Mystery Gift Crates.</p>
                  </div>
                </div>

                <div className="loop-step">
                  <div className="loop-num">3</div>
                  <div className="loop-content">
                    <h4>Troll &amp; Compete</h4>
                    <p>Deploy traps and fire weapons to hinder, freeze, or knock out rivals on your trail.</p>
                  </div>
                </div>

                <div className="loop-step">
                  <div className="loop-num">4</div>
                  <div className="loop-content">
                    <h4>Deliver Gifts</h4>
                    <p>Safely transport collected gifts back to Santa's Base to register high-value points.</p>
                  </div>
                </div>

                <div className="loop-step">
                  <div className="loop-num">5</div>
                  <div className="loop-content">
                    <h4>Victory &amp; Rewards</h4>
                    <p>The team or player with the highest total score at 12 minutes claims victory and Gold Coins!</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          7. Shop & Customization (Priority 7)
      ───────────────────────────────────────────────────────────── */}
      <section id="shop" className="home-section shop-section">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">COSMETICS &amp; STYLE</span>
            <h2 className="section-title">Item Shop &amp; Customization</h2>
            <p className="section-subtitle">
              Express your holiday personality on the battlefield with stylish skins and hilarious emotes!
            </p>
          </div>

          <div className="shop-grid">
            <div className="shop-category-card">
              <span className="shop-cat-icon">🦌</span>
              <h3 className="shop-cat-title">Character Skins</h3>
              <p className="shop-cat-desc">
                Unique festive outfits, holiday scarves, Santa hats, and seasonal costume themes for your reindeer.
              </p>
            </div>

            <div className="shop-category-card">
              <span className="shop-cat-icon">✨</span>
              <h3 className="shop-cat-title">Tool &amp; Weapon Skins</h3>
              <p className="shop-cat-desc">
                Vibrant visual re-skins for your boxing gloves, ice blasters, and festive trap boxes.
              </p>
            </div>

            <div className="shop-category-card">
              <span className="shop-cat-icon">🎉</span>
              <h3 className="shop-cat-title">Emotes &amp; Taunts</h3>
              <p className="shop-cat-desc">
                Humorous in-game animations including laughing, joyful dancing, snowball juggling, and holiday celebrations.
              </p>
            </div>
          </div>

          {/* Fair Play Commitment Banner */}
          <div className="fair-play-box">
            <div className="fair-play-icon">⚖️</div>
            <div className="fair-play-content">
              <h4>Strict Fair-Play Commitment</h4>
              <p>
                All items in the Item Shop are <strong>strictly cosmetic</strong>. They do NOT boost damage, movement speed,
                health pool, or match scores. Every victory in Troll Arena is determined 100% by player skill and teamwork!
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          8. Rewards & Currency (Priority 8 – Additional Section)
      ───────────────────────────────────────────────────────────── */}
      <section id="currency" className="home-section currency-section">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">IN-GAME ECONOMY</span>
            <h2 className="section-title">Rewards &amp; Currency System</h2>
            <p className="section-subtitle">
              Earn free rewards just by playing matches, or top up gems to support development and grab exclusive skins.
            </p>
          </div>

          <div className="currency-grid">
            {/* Gold Coins */}
            <div className="currency-card gold-card">
              <div className="currency-card-top">
                <span className="currency-symbol">🪙</span>
                <span className="currency-type-badge">FREE EARNED</span>
              </div>
              <h3 className="currency-name">Gold Coins</h3>
              <p className="currency-desc">
                The primary in-game currency earned freely after completing matches, achieving high scores,
                and finishing daily challenge missions.
              </p>
              <ul className="currency-uses">
                <li>✓ Earned naturally via match participation</li>
                <li>✓ Unlock standard character skins &amp; emotes</li>
                <li>✓ Completely free for all players</li>
              </ul>
            </div>

            {/* Gems */}
            <div className="currency-card gems-card">
              <div className="currency-card-top">
                <span className="currency-symbol">💎</span>
                <span className="currency-type-badge gems-badge">PREMIUM</span>
              </div>
              <h3 className="currency-name">Gems</h3>
              <p className="currency-desc">
                The premium currency obtained via real-money top-ups. Used to unlock rare limited-edition skins,
                seasonal holiday battle passes, and exclusive bundles.
              </p>
              <ul className="currency-uses">
                <li>✓ Instant top-up via VietQR / PayOS</li>
                <li>✓ Unlock rare cosmetic skins &amp; legendary emotes</li>
                <li>✓ Supports ongoing game development &amp; server maintenance</li>
              </ul>
              <Link to="/topup" className="currency-btn">
                <span>Top-Up Gems Now</span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          Download Game for PC (CTA Section)
      ───────────────────────────────────────────────────────────── */}
      <section id="download" className="home-section download-cta-section">
        <div className="section-container">
          <div className="download-cta-card">
            <div className="download-badge">READY TO JUMP IN?</div>
            <h2 className="download-title">Join the Arena on PC Today</h2>
            <p className="download-desc">
              Grab your keyboard and mouse, gather your friends, and enter the most chaotic and hilarious Christmas battleground!
            </p>

            <div className="download-btn-group">
              {clientRelease?.downloadUrl ? (
                <a
                  href={clientRelease.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-download-main"
                >
                  <span className="btn-icon">📥</span>
                  <div>
                    <div className="btn-main-text">Download Game for PC</div>
                    <div className="btn-sub-text">
                      {clientRelease.version ? `v${clientRelease.version} • ` : ''}
                      Windows 10 / 11 64-bit • Direct3D 12
                    </div>
                  </div>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    alert(
                      isLoadingRelease
                        ? 'Checking for the latest PC Client release. Please try again in a moment.'
                        : 'The PC Client download is currently unavailable. Please check back later.'
                    )
                  }
                  className="btn-download-main btn-download-unavailable"
                >
                  <span className="btn-icon">📥</span>
                  <div>
                    <div className="btn-main-text">
                      {isLoadingRelease ? 'Checking Latest Build...' : 'Download Game for PC'}
                    </div>
                    <div className="btn-sub-text">Windows 10 / 11 64-bit • Direct3D 12</div>
                  </div>
                </button>
              )}

              <Link to="/topup" className="btn-join-arena">
                <span className="btn-icon">⚡</span>
                <span>Join the Arena Now</span>
              </Link>
            </div>

            {clientRelease?.releaseNotes && (
              <div className="download-release-notes">
                <span className="download-release-label">
                  {clientRelease.version ? `Release v${clientRelease.version}:` : 'Release Notes:'}
                </span>{' '}
                {clientRelease.releaseNotes}
              </div>
            )}

            <div className="system-req-hint">
              <span>🖥️ System Requirements:</span> Intel Core i5 / AMD Ryzen 3 or higher • 8 GB RAM • GTX 1050 / RX 560 or better • Keyboard &amp; Mouse
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          Footer
      ───────────────────────────────────────────────────────────── */}
      <footer className="home-footer">
        <div className="footer-container">
          <div className="footer-top">
            <div className="footer-brand">
              <div className="ta-brand-icon">⚔️</div>
              <div>
                <div className="ta-brand-name">Troll Arena: Christmas Lost Gifts</div>
                <div className="ta-brand-tag">
                  A real-time multiplayer 3D platformer race set in the frost-covered Frozen Lost Village.
                </div>
              </div>
            </div>

            <div className="footer-links">
              <Link to="/">Home</Link>
              <a href="/#about">About</a>
              <a href="/#gameplay">Gameplay</a>
              <a href="/#maps">Maps</a>
              <a href="/#arsenal">Arsenal</a>
              <a href="/#how-to-play">How to Play</a>
              <Link to="/topup">Top-Up Gems</Link>
              <a href="mailto:support@trollarena.com">Support</a>
            </div>
          </div>

          <div className="footer-bottom">
            <p>
              Developed by Team GFA26SE109 (Project Code: FA26SE071) – FPT University.
            </p>
            <p className="footer-subtext">
              &copy; {new Date().getFullYear()} Troll Arena: Christmas Lost Gifts. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
