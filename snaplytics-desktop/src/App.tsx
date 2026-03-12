import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'

import LoginPage from './pages/auth/LoginPage'
import SignupPage from './pages/auth/SignupPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'

import StaffShell from './pages/staff/StaffShell'
import DashboardPage from './pages/staff/DashboardPage'
import CustomersPage from './pages/staff/CustomersPage'
import PackagesPage from './pages/staff/PackagesPage'
import PackagesListPage from './pages/staff/PackagesListPage'
import CustomerDetailsPage from './pages/staff/CustomerDetailsPage'
import CouponsPage from './pages/staff/CouponsPage'
import OnboardingPage from './pages/staff/OnboardingPage'
import SurveyPage from './pages/staff/SurveyPage'
import ProfilePage from './pages/staff/ProfilePage'

import GuestLayout from './pages/guest/GuestLayout'
import CustomerInfoPage from './pages/guest/CustomerInfoPage'
import PackageListPage from './pages/guest/PackageListPage'
import PackageInfoPage from './pages/guest/PackageInfoPage'
import GuestProfilePage from './pages/guest/GuestProfilePage'

import { ToastProvider } from './components/ui/Toast'

function StaffGuard({ children }: { children: React.ReactNode }) {
  const { authToken, needsProfileSetup } = useAuth()
  const { pathname } = useLocation()

  if (!authToken) return <Navigate to="/" replace />
  if (needsProfileSetup && !pathname.includes('/onboarding')) return <Navigate to="/staff/onboarding" replace />
  if (!needsProfileSetup && pathname.includes('/onboarding')) return <Navigate to="/staff" replace />

  return <>{children}</>
}

function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        <Route path="/staff" element={<StaffGuard><StaffShell /></StaffGuard>}>
          <Route index element={<DashboardPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="customers/:id" element={<CustomerDetailsPage />} />
          <Route path="packages" element={<PackagesPage />} />
          <Route path="packages/list" element={<PackagesListPage />} />
          <Route path="coupons" element={<CouponsPage />} />
          <Route path="onboarding" element={<OnboardingPage />} />
          <Route path="survey" element={<SurveyPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        <Route path="/guest" element={<GuestLayout />}>
          <Route index element={<Navigate to="/guest/booking" replace />} />
          <Route path="booking" element={<CustomerInfoPage />} />
          <Route path="packages" element={<PackageListPage />} />
          <Route path="package/:id" element={<PackageInfoPage />} />
          <Route path="profile" element={<GuestProfilePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ToastProvider>
  )
}

export default App
