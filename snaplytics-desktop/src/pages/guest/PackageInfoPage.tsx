import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { apiClient } from '../../api/apiClient'
import type { Package } from '../../api/types'

const FALLBACK_IMG =
  'https://api.builder.io/api/v1/image/assets/TEMP/5b9fb9f4dc0f35f1e347009fc13d773271d54b2f?width=648'

export default function PackageInfoPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [pkg, setPkg] = useState<Package | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const customerId = sessionStorage.getItem('guestCustomerId')
    if (!customerId) {
      navigate('/guest/booking')
      return
    }
    if (!id) return
    const numId = parseInt(id, 10)
    if (isNaN(numId)) {
      setLoading(false)
      return
    }
    setLoading(true)
    apiClient.packages
      .get(numId)
      .then((data) => setPkg(data as Package | null))
      .catch(() => setPkg(null))
      .finally(() => setLoading(false))
  }, [id, navigate])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="w-12 h-12 border-4 border-gray-200 border-t-heigen-secondary rounded-full animate-spin" />
        <p className="mt-4">Loading package…</p>
      </div>
    )
  }

  if (!pkg) {
    return (
      <div className="max-w-lg mx-auto">
        <p className="text-red-600">Package not found</p>
        <Link to="/guest/packages" className="text-heigen-secondary font-semibold hover:underline mt-2 inline-block">
          Back to Packages
        </Link>
      </div>
    )
  }

  const inclusions = Array.isArray((pkg as any).inclusions) ? (pkg as any).inclusions : []

  return (
    <div className="max-w-2xl mx-auto">
      <Link to="/guest/packages" className="text-heigen-secondary font-semibold hover:underline mb-4 inline-block">
        ← Back to Packages
      </Link>
      <div className="bg-white rounded-2xl shadow-md overflow-hidden">
        <img
          src={(pkg as any).image_url || FALLBACK_IMG}
          alt={pkg.name || ''}
          className="w-full h-64 object-cover"
          onError={(e) => (e.currentTarget.src = FALLBACK_IMG)}
        />
        <div className="p-6">
          <h1 className="text-2xl font-bold text-heigen-secondary">{pkg.name}</h1>
          <p className="text-gray-600 mt-2">{pkg.description}</p>
          <p className="mt-4 text-2xl font-bold text-heigen-secondary">
            ₱{Number(pkg.price || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
          </p>
          {inclusions.length > 0 && (
            <div className="mt-6">
              <h3 className="font-semibold text-heigen-secondary mb-2">Inclusions</h3>
              <ul className="list-disc list-inside space-y-1 text-gray-600">
                {inclusions.map((inc: string, i: number) => (
                  <li key={i}>{inc}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-6 text-sm text-gray-500">
            To complete your booking, please proceed to the kiosk or contact staff.
          </p>
        </div>
      </div>
    </div>
  )
}
