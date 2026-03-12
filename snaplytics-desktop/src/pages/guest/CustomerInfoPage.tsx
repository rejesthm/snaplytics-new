import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiClient } from '../../api/apiClient'
import { useToast } from '../../components/ui/Toast'

export default function CustomerInfoPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [contactNo, setContactNo] = useState('')
  const [consent, setConsent] = useState(false)
  const [loading, setLoading] = useState(false)
  const { showToast } = useToast()
  const navigate = useNavigate()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !email.trim()) {
      showToast('Please fill in name and email', 'error')
      return
    }
    setLoading(true)
    try {
      const all = await apiClient.customers.listAll()
      const list = Array.isArray(all) ? all : (all as any)?.results || []
      const existing = list.find(
        (c: any) => c.email && String(c.email).toLowerCase() === email.trim().toLowerCase()
      )
      const payload = {
        name: name.trim(),
        email: email.trim(),
        contactNo: contactNo.trim(),
        consent: consent ? 'I Agree' : 'I Disagree',
      }
      let customer
      if (existing?.id) {
        customer = await apiClient.customers.update(existing.id, payload)
      } else {
        customer = await apiClient.customers.create(payload)
      }
      sessionStorage.setItem('guestCustomerId', String(customer?.id))
      sessionStorage.setItem('guestCustomer', JSON.stringify(customer))
      showToast('Saved. Select a package.', 'success')
      navigate('/guest/packages')
    } catch (err: any) {
      showToast(err?.message || 'Failed to save', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto">
      <h2 className="text-xl font-bold text-heigen-secondary mb-6">Booking Form - Customer Info</h2>
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-md p-6 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter full name"
            className="w-full px-4 py-2 border border-gray-300 rounded-md"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Email *</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter email"
            className="w-full px-4 py-2 border border-gray-300 rounded-md"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Contact No.</label>
          <input
            type="tel"
            value={contactNo}
            onChange={(e) => setContactNo(e.target.value)}
            placeholder="Enter contact number"
            className="w-full px-4 py-2 border border-gray-300 rounded-md"
          />
        </div>
        <div className="flex items-start gap-2">
          <input
            type="checkbox"
            id="consent"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1"
          />
          <label htmlFor="consent" className="text-sm text-gray-700">
            I hereby consent to Heigen Studio releasing my photos on public and social media platforms.
          </label>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-lg bg-heigen-secondary text-white font-bold hover:opacity-90 disabled:opacity-70"
        >
          {loading ? 'Saving...' : 'Next'}
        </button>
      </form>
    </div>
  )
}
