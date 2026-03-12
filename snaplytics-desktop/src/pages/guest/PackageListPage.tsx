import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiClient } from '../../api/apiClient'
import type { Package } from '../../api/types'

const FALLBACK_IMG =
  'https://api.builder.io/api/v1/image/assets/TEMP/5b9fb9f4dc0f35f1e347009fc13d773271d54b2f?width=648'

const MAX_RETRIES = 2
const RETRY_DELAY_MS = 1500

async function fetchWithRetry<T>(fn: () => Promise<T>, retries = MAX_RETRIES): Promise<T> {
  try {
    return await fn()
  } catch (err) {
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, RETRY_DELAY_MS))
      return fetchWithRetry(fn, retries - 1)
    }
    throw err
  }
}

export default function PackageListPage() {
  const [packages, setPackages] = useState<Package[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const loadPackages = useCallback(async () => {
    const customerId = sessionStorage.getItem('guestCustomerId')
    if (!customerId) {
      navigate('/guest/booking')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await fetchWithRetry(() => apiClient.packages.list())
      const arr = Array.isArray(data) ? data : (data as any)?.results || []
      setPackages(arr)
      const cats = [...new Set(arr.map((p: any) => p.category).filter(Boolean))].sort()
      setCategories(cats)
      if (cats.length) setSelectedCategory(cats[0])
    } catch (err: any) {
      setPackages([])
      setError(err?.message || 'Failed to load packages')
    } finally {
      setLoading(false)
    }
  }, [navigate])

  useEffect(() => {
    loadPackages()
  }, [loadPackages])

  const filtered = selectedCategory
    ? packages.filter((p: any) => String(p.category || '').toLowerCase() === selectedCategory.toLowerCase())
    : packages

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="w-12 h-12 border-4 border-gray-200 border-t-heigen-secondary rounded-full animate-spin" />
        <p className="mt-4">Loading packages…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <p className="text-red-600 font-semibold">{error}</p>
        <button
          onClick={loadPackages}
          className="px-4 py-2 rounded-lg bg-heigen-secondary text-white font-semibold hover:opacity-90"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-heigen-secondary">Select a Package</h2>
      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-lg font-semibold text-sm transition-colors ${
                selectedCategory === cat
                  ? 'bg-heigen-secondary text-white'
                  : 'bg-white text-heigen-primary hover:bg-gray-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((pkg) => (
          <div
            key={pkg.id}
            onClick={() => navigate(`/guest/package/${pkg.id}`)}
            className="bg-white rounded-2xl shadow-md overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
          >
            <img
              src={(pkg as any).image_url || FALLBACK_IMG}
              alt={pkg.name || ''}
              className="w-full h-48 object-cover"
              onError={(e) => (e.currentTarget.src = FALLBACK_IMG)}
            />
            <div className="p-4">
              <h3 className="font-bold text-heigen-secondary">{pkg.name}</h3>
              <p className="text-sm text-gray-600 mt-1 line-clamp-2">{pkg.description}</p>
              <p className="mt-2 text-lg font-bold text-heigen-secondary">
                ₱{Number(pkg.price || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        ))}
      </div>
      {!filtered.length && <p className="text-center text-gray-500">No packages available.</p>}
    </div>
  )
}
