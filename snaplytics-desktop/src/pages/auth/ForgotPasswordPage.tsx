import { useState } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../../api/authApi'
import { useToast } from '../../components/ui/Toast'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState('')
  const { showToast } = useToast()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) {
      showToast('Please provide your staff email', 'error')
      return
    }
    setLoading(true)
    setFeedback('Sending request for superuser approval...')
    try {
      const result = await authApi.resetPassword(email.trim())
      if (result.success) {
        showToast(result.message || 'Request submitted', 'success')
        setFeedback(result.message || 'If your account exists, a superuser must approve the request first.')
      } else {
        setFeedback(result.error || 'Unable to submit request at this time.')
        showToast(result.error || 'Unable to reset password', 'error')
      }
    } catch (err: any) {
      setFeedback(err?.message || 'Unable to submit request at this time.')
      showToast(err?.message || 'Unable to reset password', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-heigen-primary flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
        <h1 className="text-2xl font-bold text-heigen-secondary mb-6">Forgot Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-4 rounded-md border border-gray-300"
              placeholder="Enter your staff email"
              required
            />
          </div>
          {feedback && <p className="text-sm text-gray-600">{feedback}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 rounded-md bg-heigen-secondary text-white font-bold hover:opacity-90 disabled:opacity-70"
          >
            {loading ? 'Submitting...' : 'Request Temporary Password'}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-gray-600">
          <Link to="/" className="text-heigen-secondary font-semibold hover:underline">Back to Sign in</Link>
        </p>
      </div>
    </div>
  )
}
