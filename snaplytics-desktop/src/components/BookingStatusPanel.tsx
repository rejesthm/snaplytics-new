import { useState, useEffect, useCallback } from 'react'
import { apiClient } from '../api/apiClient'
import type { Booking } from '../api/types'

export default function BookingStatusPanel() {
  const [open, setOpen] = useState(false)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const loadBookings = useCallback(async () => {
    try {
      const all = await apiClient.bookings.listPendingOngoing()
      setBookings(Array.isArray(all) ? all : [])
    } catch (err) {
      console.error('loadPendingBookings:', err)
      setBookings([])
    }
  }, [])

  useEffect(() => {
    loadBookings()
    const id = setInterval(loadBookings, 30000)
    return () => clearInterval(id)
  }, [loadBookings])

  useEffect(() => {
    if (open) loadBookings()
  }, [open, loadBookings])

  const pendingCount = bookings.filter((b) => b.session_status === 'Pending').length

  async function handleAccept(id: number) {
    try {
      await apiClient.bookings.updateStatus(id, 'Ongoing')
      await loadBookings()
    } catch (err: any) {
      alert('Failed to accept booking: ' + err?.message)
      await loadBookings()
    }
  }

  async function handleDeny(id: number) {
    if (!confirm('Deny this booking? This cannot be undone.')) return
    try {
      await apiClient.bookings.removeById(id)
      await loadBookings()
    } catch (err: any) {
      alert('Failed to deny booking: ' + err?.message)
      await loadBookings()
    }
  }

  async function handleDone(id: number) {
    try {
      await apiClient.bookings.updateStatus(id, 'BOOKED')
      await loadBookings()
    } catch (err: any) {
      alert('Failed to complete booking: ' + err?.message)
      await loadBookings()
    }
  }

  async function handleCancel(id: number) {
    if (!confirm('Move this booking back to Pending?')) return
    try {
      await apiClient.bookings.updateStatus(id, 'Pending')
      await loadBookings()
    } catch (err: any) {
      alert('Failed to cancel booking: ' + err?.message)
      await loadBookings()
    }
  }

  async function handleRefresh() {
    setRefreshing(true)
    try {
      await loadBookings()
      window.dispatchEvent(new CustomEvent('staff-refresh'))
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/50 z-[9999] ${open ? 'block' : 'hidden'}`}
        onClick={() => setOpen(false)}
        aria-hidden
      />
      {open && (
        <div className="booking-status-panel">
          <div className="booking-status-header">
            <h2 className="text-white font-bold text-lg m-0">BOOKING STATUS</h2>
            <button
              onClick={() => setOpen(false)}
              className="bg-transparent border-none text-white text-2xl cursor-pointer p-0 w-9 h-9 flex items-center justify-center hover:opacity-70"
            >
              ×
            </button>
          </div>
          <div className="p-4 overflow-y-auto flex-1">
            {loading ? (
              <div className="flex items-center justify-center gap-3 py-10 text-gray-600">
                <div className="w-6 h-6 border-2 border-gray-200 border-t-heigen-secondary rounded-full animate-spin" />
                <span>Loading bookings…</span>
              </div>
            ) : !bookings.length ? (
              <div className="text-center py-10 text-gray-500">No pending bookings</div>
            ) : (
              bookings.map((b) => {
                const status = b.session_status ?? 'Pending'
                const isPending = status === 'Pending'
                const isOngoing = status === 'Ongoing'
                const name = b.customer_name ?? 'Unknown Customer'
                const dateStr = b.date ?? b.preferred_date ?? '—'
                return (
                  <div key={b.id} className="booking-item flex flex-col sm:flex-row sm:items-center gap-3 p-3 bg-white rounded-xl shadow mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-gray-500">Customer</div>
                      <div className="font-semibold text-gray-800 truncate">{name}</div>
                      <div className="text-xs text-gray-600 mt-0.5">
                        <span className="text-gray-500">Date:</span> {dateStr}
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold text-white mt-1 ${
                          isPending ? 'bg-orange-500' : 'bg-blue-600'
                        }`}
                      >
                        {status}
                      </span>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      {isPending && (
                        <>
                          <button
                            onClick={() => handleAccept(b.id)}
                            className="booking-action-btn start px-3 py-1.5 rounded text-xs font-semibold"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleDeny(b.id)}
                            className="booking-action-btn deny px-3 py-1.5 rounded text-xs font-semibold"
                          >
                            Deny
                          </button>
                        </>
                      )}
                      {isOngoing && (
                        <>
                          <button
                            onClick={() => handleDone(b.id)}
                            className="booking-action-btn done px-3 py-1.5 rounded text-xs font-semibold"
                          >
                            Done
                          </button>
                          <button
                            onClick={() => handleCancel(b.id)}
                            className="booking-action-btn cancel px-3 py-1.5 rounded text-xs font-semibold"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen(true)}
        className="floating-notification-btn"
        aria-label="Notifications"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path
            d="M4.50763 17.625H19.4933C19.9097 17.625 20.1458 16.961 19.9006 16.5805C19.3329 15.6996 18.7814 14.401 18.7814 12.835L18.8058 10.6931C18.8058 6.44431 15.7588 3 12 3C8.29581 3 5.29296 6.39431 5.29296 10.5814L5.26855 12.835C5.26855 14.3903 4.69736 15.6818 4.10557 16.5624C3.85054 16.9419 4.08602 17.625 4.50763 17.625Z"
            fill="white"
          />
          <path d="M9.33333 21C9.33333 22.1 10.1 23 12 23C13.9 23 14.6667 22.1 14.6667 21H9.33333Z" fill="white" />
        </svg>
        {pendingCount > 0 && (
          <span className="notification-badge">{pendingCount}</span>
        )}
      </button>

      <button
        onClick={handleRefresh}
        disabled={refreshing}
        className="global-refresh-btn"
        aria-label="Refresh"
        title="Refresh"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={refreshing ? 'animate-spin' : ''}
        >
          <polyline points="23 4 23 10 17 10" />
          <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
        </svg>
      </button>
    </>
  )
}
