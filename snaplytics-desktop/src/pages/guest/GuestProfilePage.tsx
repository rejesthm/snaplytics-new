import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

export default function GuestProfilePage() {
  const [customer, setCustomer] = useState<any>(null)

  useEffect(() => {
    const stored = sessionStorage.getItem('guestCustomer')
    if (stored) {
      try {
        setCustomer(JSON.parse(stored))
      } catch {
        setCustomer(null)
      }
    }
  }, [])

  if (!customer) {
    return (
      <div className="max-w-lg mx-auto">
        <h2 className="text-xl font-bold text-heigen-secondary mb-4">Profile</h2>
        <p className="text-gray-600">No guest profile found. Start a booking to create one.</p>
        <Link to="/guest/booking" className="inline-block mt-4 text-heigen-secondary font-semibold hover:underline">
          Start Booking
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto">
      <h2 className="text-xl font-bold text-heigen-secondary mb-6">Profile</h2>
      <div className="bg-white rounded-2xl shadow-md p-6 space-y-4">
        <div className="flex justify-between py-2 border-b border-gray-100">
          <span className="text-gray-500 font-semibold">Name</span>
          <span>{customer.name ?? ''}</span>
        </div>
        <div className="flex justify-between py-2 border-b border-gray-100">
          <span className="text-gray-500 font-semibold">Email</span>
          <span>{customer.email ?? ''}</span>
        </div>
        <div className="flex justify-between py-2 border-b border-gray-100">
          <span className="text-gray-500 font-semibold">Contact</span>
          <span>{customer.contactNo ?? ''}</span>
        </div>
        <div className="flex justify-between py-2">
          <span className="text-gray-500 font-semibold">Consent</span>
          <span>{customer.consent ?? '—'}</span>
        </div>
      </div>
      <Link to="/guest/booking" className="inline-block mt-6 text-heigen-secondary font-semibold hover:underline">
        Edit / New Booking
      </Link>
    </div>
  )
}
