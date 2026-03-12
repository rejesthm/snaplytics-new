import { useState } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { authApi } from '../../api/authApi'
import { useEffect } from 'react'
import BookingStatusPanel from '../../components/BookingStatusPanel'

function getInitials(fullName: string) {
  if (!fullName) return 'NE'
  const parts = fullName.trim().split(' ').filter(Boolean)
  const first = parts[0]?.[0] || 'N'
  const last = parts.length > 1 ? parts[parts.length - 1][0] : 'E'
  return `${first}${last}`.toUpperCase()
}

function buildFallbackAvatar(fullName: string) {
  const initials = getInitials(fullName)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="100%" height="100%" fill="#E8F0F2"/><text x="50%" y="54%" font-size="72" text-anchor="middle" fill="#165166" font-family="Segoe UI, sans-serif" dy=".1em">${initials}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export default function StaffShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [logoutModalOpen, setLogoutModalOpen] = useState(false)
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const titleMap: Record<string, string> = {
    '/staff': 'Dashboard',
    '/staff/customers': 'Customer Data',
    '/staff/packages': 'Package List',
    '/staff/coupons': 'Coupons',
    '/staff/survey': 'Survey Form',
    '/staff/profile': 'Profile',
    '/staff/onboarding': 'Onboarding',
  }
  const pageTitle = titleMap[pathname] || (pathname.includes('/customers/') ? 'Customer Details' : pathname.includes('/packages/list') ? 'Package List' : 'Staff')

  useEffect(() => {
    authApi.getProfile().then((res) => {
      if (res.success && res.profile?.profile_photo_url) {
        setProfilePhoto(res.profile.profile_photo_url)
      }
    })
  }, [])

  const fullName = user?.name || user?.email || 'New User'
  const avatarSrc = profilePhoto || buildFallbackAvatar(fullName)

  async function handleLogout() {
    await logout()
    setLogoutModalOpen(false)
    navigate('/')
  }

  const navItems = [
    { to: '/staff', end: true, label: 'Dashboard', icon: '📊' },
    { to: '/staff/customers', end: false, label: 'Customer Data', icon: '👥' },
    { to: '/staff/packages', end: false, label: 'Package List', icon: '📦' },
    { to: '/staff/coupons', end: true, label: 'Coupons', icon: '🎫' },
    { to: '/staff/survey', end: true, label: 'Survey Form', icon: '📝' },
  ]

  const bottomItems = [
    { to: '/staff/profile', end: true, label: 'Profile', icon: '👤' },
  ]

  return (
    <div className="bg-heigen-accent min-h-screen">
      <div
        className={`mobile-overlay ${sidebarOpen ? 'show' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />
      <aside className={`sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
        <button
          className="lg:hidden absolute top-4 right-4 text-white text-xl"
          onClick={() => setSidebarOpen(false)}
        >
          ✕
        </button>
        <div className="flex flex-col items-center gap-3 pt-6 pb-8">
          <img
            src="https://api.builder.io/api/v1/image/assets/TEMP/0fdade257f0aa6c53979aa05f0c346a41b70e926?width=475"
            alt="Heigen Logo"
            className="w-[220px] h-[90px]"
          />
        </div>
        <nav className="flex flex-col w-full px-6 gap-[18px] flex-1 overflow-y-auto">
          <div className="flex flex-col gap-0">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `nav-item flex items-center gap-3 px-4 py-3 rounded-lg font-bold text-sm transition-colors ${
                    isActive ? 'active bg-white text-heigen-secondary' : 'text-[#F6EFE3] hover:bg-[#F6EFE3] hover:text-heigen-secondary'
                  }`
                }
              >
                <span>{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="w-full h-px bg-white/20 my-2" />
          <div className="flex flex-col gap-0">
            {bottomItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `nav-item flex items-center gap-3 px-4 py-3 rounded-lg font-bold text-sm transition-colors ${
                    isActive ? 'active bg-white text-heigen-secondary' : 'text-[#F6EFE3] hover:bg-[#F6EFE3] hover:text-heigen-secondary'
                  }`
                }
              >
                <span>{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
            <button
              onClick={() => setLogoutModalOpen(true)}
              className="nav-item flex items-center gap-3 px-4 py-3 rounded-lg font-bold text-sm text-[#F6EFE3] hover:bg-[#F6EFE3] hover:text-heigen-secondary transition-colors w-full text-left"
            >
              <span>🚪</span>
              Logout
            </button>
          </div>
        </nav>
      </aside>

      <div className="main-content">
        <header className="header px-4 lg:px-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-heigen-primary hover:bg-gray-100 p-2 rounded"
            >
              <div className="menu-icon">
                <span />
                <span />
                <span />
              </div>
            </button>
            <h1 className="text-heigen-primary font-bold text-[20px] lg:text-[28px]">
              {pageTitle}
            </h1>
          </div>
          <div className="flex items-center gap-2 lg:gap-4">
            <div className="hidden sm:flex flex-col items-end gap-1">
              <div className="text-heigen-primary font-bold text-[14px] lg:text-[18px]">
                {fullName}
              </div>
              <div className="text-heigen-primary font-bold text-[12px] lg:text-[14px]">
                {user?.role || 'STAFF'}
              </div>
            </div>
            <img
              src={avatarSrc}
              alt="User Avatar"
              className="w-[48px] h-[48px] lg:w-[61px] lg:h-[61px] rounded-full object-cover"
            />
          </div>
        </header>

        <main className="p-4 lg:p-8 min-h-[60vh]">
          <Outlet />
        </main>
      </div>

      {logoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-xl w-[90%] max-w-md p-6">
            <h2 className="text-xl font-bold text-heigen-secondary mb-4">Confirm Logout</h2>
            <p className="text-gray-600 mb-6">Are you sure you want to log out?</p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setLogoutModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-gray-200 text-gray-700 font-semibold hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-lg bg-heigen-secondary text-white font-semibold hover:bg-[#0d3d4d]"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      <BookingStatusPanel />
    </div>
  )
}
