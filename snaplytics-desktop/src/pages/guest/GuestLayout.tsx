import { useState } from 'react'
import { Outlet, NavLink } from 'react-router-dom'

export default function GuestLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="min-h-screen bg-heigen-accent">
      <div
        className={`fixed inset-0 bg-black/50 z-40 lg:hidden ${sidebarOpen ? 'block' : 'hidden'}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />
      <aside
        className={`fixed left-0 top-0 h-full w-64 bg-heigen-primary shadow-lg z-50 transform transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col items-center pt-6 pb-8">
          <img
            src="https://api.builder.io/api/v1/image/assets/TEMP/95d7e6647fe0f0196e3e1fcbde41e437ac52b682?width=475"
            alt="Héigen Studio"
            className="w-40 h-16 object-contain"
          />
        </div>
        <nav className="px-4 space-y-1">
          <NavLink
            to="/guest/booking"
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg font-semibold text-sm transition-colors ${
                isActive ? 'bg-white text-heigen-secondary' : 'text-heigen-cream hover:bg-white/10'
              }`
            }
          >
            Booking Form
          </NavLink>
          <NavLink
            to="/guest/profile"
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg font-semibold text-sm transition-colors ${
                isActive ? 'bg-white text-heigen-secondary' : 'text-heigen-cream hover:bg-white/10'
              }`
            }
          >
            Profile
          </NavLink>
        </nav>
      </aside>
      <div className="lg:ml-64 min-h-screen">
        <header className="h-20 bg-heigen-cream shadow flex items-center justify-between px-4 lg:px-6">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 text-heigen-primary"
          >
            <div className="w-6 h-6 flex flex-col justify-between">
              <span className="block h-0.5 bg-heigen-primary" />
              <span className="block h-0.5 bg-heigen-primary" />
              <span className="block h-0.5 bg-heigen-primary" />
            </div>
          </button>
          <h1 className="text-heigen-primary font-bold text-xl">Guest</h1>
          <div className="flex items-center gap-2">
            <span className="text-heigen-primary font-semibold text-sm">CUSTOMER</span>
            <span className="text-heigen-primary text-xs">Guest Account</span>
          </div>
        </header>
        <main className="p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
