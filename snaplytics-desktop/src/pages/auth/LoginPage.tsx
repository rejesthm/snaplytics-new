import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../components/ui/Toast'

export default function LoginPage() {
  const { login, authToken, needsProfileSetup } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (authToken) {
      navigate(needsProfileSetup ? '/staff/onboarding' : '/staff', { replace: true })
    }
  }, [authToken, needsProfileSetup, navigate])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email || !password) {
      showToast('Please fill in all fields', 'error')
      return
    }
    setLoading(true)
    try {
      const result = await login(email, password)
      if (result.success) {
        showToast('Login successful!', 'success')
        navigate('/staff')
      } else {
        showToast(result.error || 'Login failed', 'error')
      }
    } catch (err: any) {
      showToast(err?.message || 'Login failed', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-heigen-primary overflow-hidden relative">
      <img
        src="https://api.builder.io/api/v1/image/assets/TEMP/a1ef3d09429c4b2a9a729acef3e490d3cfd0c7d5?width=3072"
        alt="Background"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="bg-heigen-primary rounded-2xl shadow-2xl p-8 sm:p-10">
          <div className="flex justify-center mb-8">
            <img
              src="https://api.builder.io/api/v1/image/assets/TEMP/689019050cfe880186e4586b7b88387cd4c3cc1e?width=444"
              alt="Heigen Logo"
              className="h-16 sm:h-20 w-auto"
            />
          </div>
          <div className="text-center mb-8">
            <h1 className="text-white text-2xl font-bold mb-2">Sign in</h1>
            <p className="text-white text-sm font-semibold">Use your Heigen account.</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-email" className="block text-white text-sm font-semibold mb-1">
                Email
              </label>
              <input
                type="email"
                id="login-email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-4 rounded-md text-gray-800 text-sm"
                placeholder="Enter your email"
              />
            </div>
            <div>
              <label htmlFor="login-password" className="block text-white text-sm font-semibold mb-1">
                Password
              </label>
              <input
                type="password"
                id="login-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 px-4 rounded-md text-gray-800 text-sm"
                placeholder="Enter your password"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-md bg-heigen-secondary text-white text-base font-bold hover:opacity-90 disabled:opacity-70"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
            <div className="flex items-center justify-center gap-6 pt-2">
              <Link
                to="/guest/booking"
                className="text-white text-sm font-bold hover:underline"
              >
                Guest?
              </Link>
              <Link
                to="/forgot-password"
                className="text-white text-sm font-bold hover:underline"
              >
                Forgot Password
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
