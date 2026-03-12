import React, { useState, useEffect, useCallback } from 'react'
import { apiClient } from '../../api/apiClient'
import type { Coupon, Customer } from '../../api/types'
import { useToast } from '../../components/ui/Toast'

function formatDiscount(c: Coupon): string {
  if (c.discount_type === 'percent') {
    return `${c.discount_value}% off`
  }
  return `₱${c.discount_value.toFixed(0)} off`
}

function generateRandomCouponCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const len = 8
  let code = ''
  for (let i = 0; i < len; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return `CPN-${code}`
}

function SendToCustomersModal({
  coupon,
  onClose,
  onSent,
}: {
  coupon: Coupon
  onClose: () => void
  onSent: () => void
}) {
  const { showToast } = useToast()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [sending, setSending] = useState(false)

  const pageSize = 15
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))

  const loadCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiClient.customers.listPaginated({
        page: currentPage,
        page_size: pageSize,
        search: searchTerm || undefined,
      })
      if (data) {
        setCustomers(data.results)
        setTotalCount(data.count)
      } else {
        setCustomers([])
        setTotalCount(0)
      }
    } catch {
      setCustomers([])
      setTotalCount(0)
    } finally {
      setLoading(false)
    }
  }, [currentPage, searchTerm])

  useEffect(() => {
    loadCustomers()
  }, [loadCustomers])

  function handleSelectAll() {
    const ids = customers.map((c) => c.id)
    if (selectedIds.size === ids.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(ids))
    }
  }

  function handleSelectRow(id: number) {
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelectedIds(next)
  }

  async function handleSend() {
    if (!selectedIds.size) {
      showToast('Select at least one customer', 'error')
      return
    }
    setSending(true)
    try {
      const res = await apiClient.coupons.send(coupon.id, [...selectedIds])
      if (res) {
        showToast(`Sent to ${res.sent} customer(s)`, 'success')
        onSent()
        onClose()
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to send', 'error')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b">
          <h3 className="text-xl font-bold text-heigen-secondary">Send Coupon: {coupon.code}</h3>
          <p className="text-sm text-gray-500 mt-1">Select customers to send this coupon to</p>
        </div>
        <div className="p-4 border-b">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1) }}
            placeholder="Search by name, email, or ID"
            className="w-full px-4 py-2 border rounded-lg"
          />
        </div>
        <div className="flex-1 overflow-auto p-4 min-h-[200px]">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-10 h-10 border-4 border-gray-200 border-t-heigen-secondary rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2 pb-2 border-b">
                <input
                  type="checkbox"
                  checked={selectedIds.size === customers.length && customers.length > 0}
                  onChange={handleSelectAll}
                  className="w-4 h-4"
                />
                <span className="text-sm font-semibold">Select all on page</span>
              </div>
              {customers.map((c) => (
                <div key={c.id} className="flex items-center gap-2 py-2 border-b border-gray-100">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(c.id)}
                    onChange={() => handleSelectRow(c.id)}
                    className="w-4 h-4"
                  />
                  <span className="flex-1">{c.name || c.email || `#${c.id}`}</span>
                  <span className="text-sm text-gray-500">{c.email}</span>
                </div>
              ))}
              {!customers.length && <p className="text-gray-500 py-4">No customers found</p>}
            </div>
          )}
        </div>
        <div className="p-4 border-t flex justify-between items-center">
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="px-3 py-1 rounded-lg border disabled:opacity-50"
            >
              Prev
            </button>
            <span className="py-1 text-sm">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="px-3 py-1 rounded-lg border disabled:opacity-50"
            >
              Next
            </button>
          </div>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-4 py-2 rounded-lg border font-semibold">
              Cancel
            </button>
            <button
              onClick={handleSend}
              disabled={sending || !selectedIds.size}
              className="px-4 py-2 rounded-lg bg-heigen-secondary text-white font-semibold disabled:opacity-50"
            >
              {sending ? 'Sending…' : `Send to ${selectedIds.size} customer(s)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function CouponsPage() {
  const { showToast } = useToast()
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null)
  const [sendCoupon, setSendCoupon] = useState<Coupon | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<Coupon | null>(null)
  const [saving, setSaving] = useState(false)

  const loadCoupons = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiClient.coupons.list()
      setCoupons(Array.isArray(data) ? data : [])
    } catch {
      setCoupons([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCoupons()
  }, [loadCoupons])

  useEffect(() => {
    const handler = () => loadCoupons()
    window.addEventListener('staff-refresh', handler)
    return () => window.removeEventListener('staff-refresh', handler)
  }, [loadCoupons])

  function openCreate() {
    setEditingCoupon(null)
    setShowModal(true)
  }

  function openEdit(c: Coupon) {
    setEditingCoupon({ ...c })
    setShowModal(true)
  }

  async function handleSave(payload: {
    code: string
    description: string
    discount_type: string
    discount_value: number
    use_limit: number
    expires_at: string
  }) {
    setSaving(true)
    try {
      if (editingCoupon) {
        await apiClient.coupons.update(editingCoupon.id, payload)
        showToast('Coupon updated', 'success')
      } else {
        await apiClient.coupons.create(payload)
        showToast('Coupon created', 'success')
      }
      setShowModal(false)
      setEditingCoupon(null)
      await loadCoupons()
    } catch (err: any) {
      showToast(err?.message || 'Failed to save', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!showDeleteConfirm) return
    setSaving(true)
    try {
      await apiClient.coupons.remove(showDeleteConfirm.id)
      showToast('Coupon deleted', 'success')
      setShowDeleteConfirm(null)
      await loadCoupons()
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 w-full max-w-[1000px] mx-auto p-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-heigen-secondary">Coupons</h1>
        <button
          onClick={openCreate}
          className="px-4 py-2 rounded-xl bg-heigen-secondary text-white font-semibold hover:opacity-90"
        >
          Create Coupon
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-md overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="w-12 h-12 border-4 border-gray-200 border-t-heigen-secondary rounded-full animate-spin" />
            <p className="mt-4 text-heigen-primary font-semibold">Loading coupons…</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b-2 border-gray-200 bg-gray-50">
                  <th className="text-left py-4 px-4 font-semibold text-gray-700">Code</th>
                  <th className="text-left py-4 px-4 font-semibold text-gray-700">Description</th>
                  <th className="text-left py-4 px-4 font-semibold text-gray-700">Discount</th>
                  <th className="text-left py-4 px-4 font-semibold text-gray-700">Use Limit</th>
                  <th className="text-left py-4 px-4 font-semibold text-gray-700">Expires</th>
                  <th className="text-left py-4 px-4 font-semibold text-gray-700">Sent</th>
                  <th className="text-left py-4 px-4 font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => (
                  <tr key={c.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-mono font-semibold">{c.code}</td>
                    <td className="py-3 px-4 text-gray-600 text-sm max-w-[200px] truncate">
                      {c.description || '—'}
                    </td>
                    <td className="py-3 px-4">{formatDiscount(c)}</td>
                    <td className="py-3 px-4">{c.use_limit === 0 ? 'Unlimited' : c.use_limit}</td>
                    <td className="py-3 px-4 text-sm">
                      {c.expires_at ? new Date(c.expires_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3 px-4">{c.sent_count ?? 0}</td>
                    <td className="py-3 px-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setSendCoupon(c)}
                          className="text-blue-600 text-sm font-semibold hover:underline"
                        >
                          Send
                        </button>
                        <button
                          onClick={() => openEdit(c)}
                          className="text-cyan-600 text-sm font-semibold hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(c)}
                          className="text-red-600 text-sm font-semibold hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !coupons.length && (
          <div className="py-16 text-center text-gray-500">No coupons yet. Create one to get started.</div>
        )}
      </div>

      {showModal && (
        <CouponModal
          coupon={editingCoupon}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditingCoupon(null) }}
          saving={saving}
        />
      )}

      {sendCoupon && (
        <SendToCustomersModal
          coupon={sendCoupon}
          onClose={() => setSendCoupon(null)}
          onSent={loadCoupons}
        />
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-md">
            <h3 className="text-lg font-bold text-heigen-secondary mb-2">Delete Coupon</h3>
            <p className="text-gray-600 mb-6">
              Delete coupon &quot;{showDeleteConfirm.code}&quot;? This cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 rounded-lg bg-gray-200 text-gray-700 font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-red-500 text-white font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function CouponModal({
  coupon,
  onSave,
  onClose,
  saving,
}: {
  coupon: Coupon | null
  onSave: (p: {
    code: string
    description: string
    discount_type: string
    discount_value: number
    use_limit: number
    expires_at: string
  }) => void
  onClose: () => void
  saving: boolean
}) {
  const [codeMode, setCodeMode] = useState<'manual' | 'random'>(coupon ? 'manual' : 'manual')
  const [code, setCode] = useState(coupon?.code ?? '')
  const [description, setDescription] = useState(coupon?.description ?? '')
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>(coupon?.discount_type ?? 'percent')
  const [discountValue, setDiscountValue] = useState(String(coupon?.discount_value ?? ''))
  const [useLimit, setUseLimit] = useState(String(coupon?.use_limit ?? 0))
  const [expiresAt, setExpiresAt] = useState(
    coupon?.expires_at ? coupon.expires_at.slice(0, 10) : ''
  )

  const isEdit = !!coupon

  function handleGenerateCode() {
    setCode(generateRandomCouponCode())
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const val = parseFloat(discountValue)
    const limit = parseInt(useLimit, 10)
    if (!code.trim()) {
      return
    }
    if (isNaN(val) || val <= 0) return
    onSave({
      code: code.trim().toUpperCase(),
      description: description.trim(),
      discount_type: discountType,
      discount_value: val,
      use_limit: isNaN(limit) || limit < 0 ? 0 : limit,
      expires_at: expiresAt || '',
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-xl p-6 max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-heigen-secondary mb-6">
          {coupon ? 'Edit Coupon' : 'Create Coupon'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Code</label>
            {!isEdit ? (
              <>
                <div className="flex gap-4 mb-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="codeMode"
                      checked={codeMode === 'manual'}
                      onChange={() => setCodeMode('manual')}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">Enter manually</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="codeMode"
                      checked={codeMode === 'random'}
                      onChange={() => setCodeMode('random')}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">Generate random</span>
                  </label>
                </div>
                {codeMode === 'manual' ? (
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="e.g. SAVE20"
                    className="w-full px-4 py-2 border rounded-lg"
                    required
                  />
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={code}
                      readOnly
                      placeholder="Click Generate"
                      className="flex-1 px-4 py-2 border rounded-lg bg-gray-50 font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleGenerateCode}
                      className="px-4 py-2 rounded-lg border border-heigen-secondary text-heigen-secondary font-semibold hover:bg-heigen-secondary hover:text-white transition-colors"
                    >
                      Generate
                    </button>
                  </div>
                )}
                {codeMode === 'random' && !code && (
                  <p className="text-xs text-gray-500 mt-1">Click Generate to create a random code (e.g. CPN-A7X9K2M1)</p>
                )}
              </>
            ) : (
              <>
                <input
                  type="text"
                  value={code}
                  readOnly
                  className="w-full px-4 py-2 border rounded-lg bg-gray-100"
                />
                <p className="text-xs text-gray-500 mt-1">Code cannot be changed when editing</p>
              </>
            )}
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional"
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Discount Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                className="w-full px-4 py-2 border rounded-lg"
              >
                <option value="percent">Percent</option>
                <option value="fixed">Fixed Amount</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                {discountType === 'percent' ? 'Percent Off' : 'Amount (₱)'}
              </label>
              <input
                type="number"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                min="0"
                step={discountType === 'percent' ? '1' : '0.01'}
                className="w-full px-4 py-2 border rounded-lg"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Use Limit</label>
            <input
              type="number"
              value={useLimit}
              onChange={(e) => setUseLimit(e.target.value)}
              min="0"
              placeholder="0 = unlimited"
              className="w-full px-4 py-2 border rounded-lg"
            />
            <p className="text-xs text-gray-500 mt-1">0 = unlimited uses</p>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Expires At</label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 py-2 rounded-lg bg-gray-200 font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2 rounded-lg bg-heigen-secondary text-white font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
