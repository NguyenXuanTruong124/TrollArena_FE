import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '@/components/Navbar'
import authService from '@/services/authService'
import { getFriendlyErrorMessage } from '@/utils/helpers'
import './ProfilePage.css'

export default function ProfilePage() {
  const navigate = useNavigate()
  const [user, setUser] = useState(authService.getCurrentUser())
  const [loading, setLoading] = useState(true)

  // Edit display name state
  const [displayName, setDisplayName] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileMsg, setProfileMsg] = useState('')
  const [profileErr, setProfileErr] = useState('')

  // Change password state
  const [pwdForm, setPwdForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  })
  const [showPwd, setShowPwd] = useState({
    old: false,
    next: false,
    confirm: false,
  })
  const [savingPwd, setSavingPwd] = useState(false)
  const [pwdMsg, setPwdMsg] = useState('')
  const [pwdErr, setPwdErr] = useState('')

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      navigate('/login', { state: { from: '/profile' }, replace: true })
      return
    }

    let mounted = true
    authService
      .getProfile()
      .then((profile) => {
        if (!mounted) return
        if (profile) {
          setUser(profile)
          setDisplayName(profile.displayName || profile.display_name || profile.username || '')
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [navigate])

  const gems =
    user?.wallets?.gems ??
    user?.wallet?.gems ??
    user?.gems ??
    0

  const coins =
    user?.wallets?.coins ??
    user?.wallet?.coins ??
    user?.coins ??
    0

  const createdAt = user?.createdAt || user?.created_at
  const formattedJoinDate = createdAt
    ? new Date(createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'N/A'

  async function handleUpdateProfile(e) {
    e.preventDefault()
    setProfileMsg('')
    setProfileErr('')

    const trimmed = displayName.trim()
    if (!trimmed) {
      setProfileErr('Display name cannot be empty.')
      return
    }
    if (!user?.id) {
      setProfileErr('Unable to identify your account. Please sign in again.')
      return
    }

    try {
      setSavingProfile(true)
      await authService.updateProfile(user.id, { displayName: trimmed })
      const refreshed = await authService.getProfile()
      if (refreshed) {
        setUser(refreshed)
        setDisplayName(refreshed.displayName || refreshed.display_name || trimmed)
      }
      setProfileMsg('Profile updated successfully!')
    } catch (err) {
      setProfileErr(getFriendlyErrorMessage(err, 'Failed to update profile. Please try again.'))
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault()
    setPwdMsg('')
    setPwdErr('')

    if (!pwdForm.oldPassword || !pwdForm.newPassword || !pwdForm.confirmNewPassword) {
      setPwdErr('Please fill in all password fields.')
      return
    }
    if (pwdForm.newPassword.length < 6) {
      setPwdErr('New password must be at least 6 characters.')
      return
    }
    if (pwdForm.newPassword !== pwdForm.confirmNewPassword) {
      setPwdErr('New password and confirmation do not match.')
      return
    }
    if (pwdForm.oldPassword === pwdForm.newPassword) {
      setPwdErr('New password must be different from your current password.')
      return
    }

    try {
      setSavingPwd(true)
      await authService.changePassword({
        oldPassword: pwdForm.oldPassword,
        newPassword: pwdForm.newPassword,
        confirmNewPassword: pwdForm.confirmNewPassword,
      })
      setPwdMsg('Password changed successfully!')
      setPwdForm({ oldPassword: '', newPassword: '', confirmNewPassword: '' })
    } catch (err) {
      setPwdErr(getFriendlyErrorMessage(err, 'Failed to change password. Please check your current password and try again.'))
    } finally {
      setSavingPwd(false)
    }
  }

  return (
    <div className="ta-profile-page">
      <Navbar />

      <main className="ta-profile-container">
        <div className="ta-profile-header">
          <div>
            <span className="ta-profile-eyebrow">PLAYER ACCOUNT</span>
            <h1>My Profile</h1>
            <p>View your account details, wallet balance, and manage your password.</p>
          </div>
          <div className="ta-profile-quick-links">
            <Link to="/topup" className="ta-profile-btn ta-profile-btn-primary">
              💎 Top-Up Gems
            </Link>
            <Link to="/payment/history" className="ta-profile-btn ta-profile-btn-secondary">
              📜 Payment History
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="ta-profile-loading">Loading your profile...</div>
        ) : (
          <div className="ta-profile-grid">
            {/* Left column: Account Overview + Update Display Name */}
            <section className="ta-profile-card">
              <div className="ta-profile-card-head">
                <div className="ta-profile-avatar-circle">
                  {(user?.displayName || user?.username || 'P').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2>{user?.displayName || user?.display_name || user?.username || 'Player'}</h2>
                  <div className="ta-profile-badges">
                    <span className="ta-badge ta-badge-username">@{user?.username}</span>
                    <span className={`ta-badge ${user?.role === 'admin' ? 'ta-badge-admin' : 'ta-badge-role'}`}>
                      {(user?.role || 'player').toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="ta-wallet-row">
                <div className="ta-wallet-tile ta-wallet-gems">
                  <span className="ta-wallet-label">💎 Gems</span>
                  <strong>{Number(gems).toLocaleString()}</strong>
                </div>
                <div className="ta-wallet-tile ta-wallet-coins">
                  <span className="ta-wallet-label">🪙 Gold Coins</span>
                  <strong>{Number(coins).toLocaleString()}</strong>
                </div>
              </div>

              <div className="ta-profile-meta">
                <div className="ta-meta-item">
                  <span>Username</span>
                  <strong>{user?.username || 'N/A'}</strong>
                </div>
                <div className="ta-meta-item">
                  <span>Email</span>
                  <strong>{user?.email || 'No email linked'}</strong>
                </div>
                <div className="ta-meta-item">
                  <span>Member Since</span>
                  <strong>{formattedJoinDate}</strong>
                </div>
              </div>

              <form className="ta-profile-form" onSubmit={handleUpdateProfile}>
                <h3>Update Display Name</h3>
                {profileErr && <div className="ta-alert ta-alert-error">{profileErr}</div>}
                {profileMsg && <div className="ta-alert ta-alert-success">{profileMsg}</div>}

                <div className="ta-field">
                  <label htmlFor="displayName">Display Name</label>
                  <input
                    id="displayName"
                    type="text"
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value)
                      setProfileErr('')
                      setProfileMsg('')
                    }}
                    placeholder="Enter your display name"
                    maxLength={40}
                    disabled={savingProfile}
                  />
                </div>

                <button
                  type="submit"
                  className="ta-submit-btn"
                  disabled={savingProfile}
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </section>

            {/* Right column: Change Password */}
            <section className="ta-profile-card">
              <div className="ta-section-title">
                <h2>🔒 Change Password</h2>
                <p>Keep your account secure by using a strong password of at least 6 characters.</p>
              </div>

              <form className="ta-profile-form" onSubmit={handleChangePassword}>
                {pwdErr && <div className="ta-alert ta-alert-error">{pwdErr}</div>}
                {pwdMsg && <div className="ta-alert ta-alert-success">{pwdMsg}</div>}

                <div className="ta-field">
                  <label htmlFor="oldPassword">Current Password</label>
                  <div className="ta-pwd-input-wrap">
                    <input
                      id="oldPassword"
                      type={showPwd.old ? 'text' : 'password'}
                      value={pwdForm.oldPassword}
                      onChange={(e) => {
                        setPwdForm((p) => ({ ...p, oldPassword: e.target.value }))
                        setPwdErr('')
                        setPwdMsg('')
                      }}
                      placeholder="Enter current password"
                      disabled={savingPwd}
                    />
                    <button
                      type="button"
                      className="ta-pwd-toggle"
                      onClick={() => setShowPwd((s) => ({ ...s, old: !s.old }))}
                    >
                      {showPwd.old ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div className="ta-field">
                  <label htmlFor="newPassword">New Password</label>
                  <div className="ta-pwd-input-wrap">
                    <input
                      id="newPassword"
                      type={showPwd.next ? 'text' : 'password'}
                      value={pwdForm.newPassword}
                      onChange={(e) => {
                        setPwdForm((p) => ({ ...p, newPassword: e.target.value }))
                        setPwdErr('')
                        setPwdMsg('')
                      }}
                      placeholder="At least 6 characters"
                      disabled={savingPwd}
                    />
                    <button
                      type="button"
                      className="ta-pwd-toggle"
                      onClick={() => setShowPwd((s) => ({ ...s, next: !s.next }))}
                    >
                      {showPwd.next ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div className="ta-field">
                  <label htmlFor="confirmNewPassword">Confirm New Password</label>
                  <div className="ta-pwd-input-wrap">
                    <input
                      id="confirmNewPassword"
                      type={showPwd.confirm ? 'text' : 'password'}
                      value={pwdForm.confirmNewPassword}
                      onChange={(e) => {
                        setPwdForm((p) => ({ ...p, confirmNewPassword: e.target.value }))
                        setPwdErr('')
                        setPwdMsg('')
                      }}
                      placeholder="Re-enter new password"
                      disabled={savingPwd}
                    />
                    <button
                      type="button"
                      className="ta-pwd-toggle"
                      onClick={() => setShowPwd((s) => ({ ...s, confirm: !s.confirm }))}
                    >
                      {showPwd.confirm ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="ta-submit-btn ta-submit-btn-gold"
                  disabled={savingPwd}
                >
                  {savingPwd ? 'Updating Password...' : 'Update Password'}
                </button>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
