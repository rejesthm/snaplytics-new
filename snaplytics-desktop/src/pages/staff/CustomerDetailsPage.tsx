import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { apiClient } from '../../api/apiClient'
import type { Customer, Coupon } from '../../api/types'
import { useToast } from '../../components/ui/Toast'

function normalizeConsent(value: unknown): string {
  if (value === true) return 'I Agree'
  if (value === false || value === null || value === undefined) return 'I Disagree'
  const v = String(value).trim().toLowerCase()
  if (['i agree', 'agree', 'yes', 'approved', 'true'].includes(v)) return 'I Agree'
  if (['i disagree', 'disagree', 'no', 'not approved', 'false'].includes(v)) return 'I Disagree'
  return String(value)
}

const LOW_RENEWAL_BANDS = ['very_unlikely', 'unlikely']

// Simple cache for customer details (prefetch + instant back from list)
const CACHE_TTL_MS = 60_000
const customerCache = new Map<number, { data: Customer; timestamp: number }>()
export function getCachedCustomer(id: number): Customer | null {
  const entry = customerCache.get(id)
  if (!entry) return null
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    customerCache.delete(id)
    return null
  }
  return entry.data
}
export function setCachedCustomer(id: number, data: Customer) {
  customerCache.set(id, { data, timestamp: Date.now() })
}
export function prefetchCustomerDetails(id: number) {
  if (getCachedCustomer(id)) return
  apiClient.customers.get(id).then((data: any) => {
    if (data && Array.isArray(data.bookings)) {
      data.bookings = data.bookings.filter(
        (b: any) => !b.session_status || b.session_status === 'BOOKED'
      )
    }
    setCachedCustomer(id, data as Customer)
  }).catch(() => {})
}

export default function CustomerDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const { showToast } = useToast()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [renewal, setRenewal] = useState<{ renewal_band?: string; status_text?: string } | null>(null)
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [couponsLoading, setCouponsLoading] = useState(false)
  const [selectedCouponId, setSelectedCouponId] = useState<number | ''>('')
  const [sendingCoupon, setSendingCoupon] = useState(false)
  const [loading, setLoading] = useState(true)

  const numId = id ? parseInt(id, 10) : NaN

  useEffect(() => {
    if (!id || isNaN(numId)) {
      setLoading(false)
      return
    }
    setLoading(true)
    setRenewal(null)
    setCoupons([])

    const cached = getCachedCustomer(numId)
    if (cached) {
      setCustomer(cached)
      setLoading(false)
    }

    const fetchCustomer = apiClient.customers.get(numId).then((data: any) => {
      if (data && Array.isArray((data as any).bookings)) {
        (data as any).bookings = (data as any).bookings.filter(
          (b: any) => !b.session_status || b.session_status === 'BOOKED'
        )
      }
      setCachedCustomer(numId, data as Customer)
      setCustomer(data as Customer)
    }).catch(() => { if (!cached) setCustomer(null) }).finally(() => { if (!cached) setLoading(false) })

    const fetchRenewal = apiClient.renewal.forCustomer(numId).then((data: any) => {
      if (data && data.renewal_band) setRenewal(data)
      else setRenewal(null)
    }).catch(() => setRenewal(null))

    // Run customer + renewal in parallel; coupons deferred until we know we need them
    Promise.all([fetchCustomer, fetchRenewal])
  }, [id, numId])

  // Load coupons only when renewal is low (showCouponSuggestion) — saves a request for most customers
  const loadCouponsIfNeeded = useCallback(() => {
    if (coupons.length > 0 || couponsLoading) return
    if (!renewal || !LOW_RENEWAL_BANDS.includes(renewal.renewal_band || '')) return
    setCouponsLoading(true)
    apiClient.coupons.list().then((data) => {
      setCoupons(Array.isArray(data) ? data : [])
    }).catch(() => setCoupons([])).finally(() => setCouponsLoading(false))
  }, [renewal, coupons.length, couponsLoading])

  useEffect(() => {
    loadCouponsIfNeeded()
  }, [loadCouponsIfNeeded])

  async function handleSendCoupon() {
    if (!selectedCouponId || !customer) return
    setSendingCoupon(true)
    try {
      const res = await apiClient.coupons.send(Number(selectedCouponId), [customer.id])
      if (res && res.sent > 0) {
        showToast('Coupon sent successfully', 'success')
        setSelectedCouponId('')
      } else {
        showToast('Coupon was already sent to this customer', 'error')
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to send coupon', 'error')
    } finally {
      setSendingCoupon(false)
    }
  }

  const showCouponSuggestion = renewal && LOW_RENEWAL_BANDS.includes(renewal.renewal_band || '')

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="w-12 h-12 border-4 border-gray-200 border-t-heigen-secondary rounded-full animate-spin" />
        <p className="mt-4">Loading customer…</p>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="p-10">
        <p className="text-red-600">Customer not found</p>
        <Link to="/staff/customers" className="text-heigen-secondary font-semibold hover:underline mt-2 inline-block">
          Back to Customers
        </Link>
      </div>
    )
  }

  const bookings = (customer as any).bookings || []
  const bookingCount = bookings.length

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-4">
        <Link to="/staff/customers" className="text-heigen-secondary font-semibold hover:underline">
          ← Back to Customers
        </Link>
      </div>
      {showCouponSuggestion && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6">
          <h3 className="font-bold text-amber-800 mb-2">Low return probability</h3>
          <p className="text-amber-700 text-sm mb-4">
            {renewal?.status_text || 'Consider sending a coupon to encourage this customer to return.'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCouponId}
              onChange={(e) => setSelectedCouponId(e.target.value ? Number(e.target.value) : '')}
              className="px-3 py-2 border border-amber-300 rounded-lg bg-white min-w-[180px]"
            >
              <option value="">{couponsLoading ? 'Loading coupons…' : 'Select a coupon'}</option>
              {coupons.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} ({c.discount_type === 'percent' ? `${c.discount_value}%` : `₱${c.discount_value}`})
                </option>
              ))}
            </select>
            <button
              onClick={handleSendCoupon}
              disabled={!selectedCouponId || sendingCoupon}
              className="px-4 py-2 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700 disabled:opacity-50"
            >
              {sendingCoupon ? 'Sending…' : 'Send coupon'}
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-md p-6">
        <h2 className="text-xl font-bold text-heigen-secondary mb-6">{customer.name}'s Details</h2>
        <div className="grid gap-4">
          <div className="flex justify-between py-2 border-b border-gray-100">
            <span className="text-gray-500 font-semibold">Full name</span>
            <span>{customer.name ?? ''}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-gray-100">
            <span className="text-gray-500 font-semibold">Consent</span>
            <span>{normalizeConsent(customer.consent)}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-gray-100">
            <span className="text-gray-500 font-semibold">Email</span>
            <span>{customer.email ?? ''}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-gray-100">
            <span className="text-gray-500 font-semibold">Contact no.</span>
            <span>{customer.contactNo ?? ''}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-gray-100">
            <span className="text-gray-500 font-semibold">Bookings</span>
            <span>{bookingCount}</span>
          </div>
        </div>
      </div>
      <div className="bg-white rounded-2xl shadow-md p-6">
        <h3 className="font-bold text-heigen-secondary mb-4">Booking History</h3>
        {!bookings.length ? (
          <p className="text-gray-500">No booking history</p>
        ) : (
          <div className="space-y-3">
            {bookings.map((b: any) => (
              <div
                key={b.id}
                className="flex items-center justify-between py-3 px-4 bg-gray-50 rounded-lg"
              >
                <div>
                  <span className="font-semibold">#{b.id}</span>
                  <span className="ml-2 text-gray-600">{b.packageName || b.package_name || 'Package'}</span>
                </div>
                <span className="text-sm text-gray-500">
                  {b.session_date || b.date ? new Date(b.session_date || b.date).toLocaleDateString() : ''}
                </span>
                <span className="text-xs font-semibold px-2 py-1 rounded bg-green-100 text-green-800">
                  {b.session_status || 'BOOKED'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
