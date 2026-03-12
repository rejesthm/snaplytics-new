import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiClient } from '../../api/apiClient'
import { prefetchCustomerDetails } from './CustomerDetailsPage'
import type { Customer } from '../../api/types'

const ITEMS_PER_PAGE = 15

function normalizeConsent(value: unknown): string {
  if (value === true) return 'I Agree'
  if (value === false || value === null || value === undefined) return 'I Disagree'
  const v = String(value).trim().toLowerCase()
  if (['i agree', 'agree', 'yes', 'approved', 'true'].includes(v)) return 'I Agree'
  if (['i disagree', 'disagree', 'no', 'not approved', 'false'].includes(v)) return 'I Disagree'
  return String(value)
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<'default' | 'select' | 'edit'>('default')
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set())
  const [currentPage, setCurrentPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const [modifiedFilter, setModifiedFilter] = useState<string | null>(null)
  const [sort, setSort] = useState('id-asc')
  const [showModal, setShowModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()

  const loadCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiClient.customers.listPaginated({
        page: currentPage,
        page_size: ITEMS_PER_PAGE,
        search: searchTerm || undefined,
        modified: modifiedFilter || undefined,
        sort,
      })
      if (data) {
        setCustomers(data.results)
        setTotalCount(data.count)
      } else {
        setCustomers([])
        setTotalCount(0)
      }
    } catch (err) {
      console.error('loadCustomers:', err)
      setCustomers([])
      setTotalCount(0)
    } finally {
      setLoading(false)
    }
  }, [currentPage, searchTerm, modifiedFilter, sort])

  useEffect(() => {
    loadCustomers()
  }, [loadCustomers])

  useEffect(() => {
    const handler = () => loadCustomers()
    window.addEventListener('staff-refresh', handler)
    return () => window.removeEventListener('staff-refresh', handler)
  }, [loadCustomers])

  const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE))
  const visible = customers

  function handleSelectAll() {
    const pageIds = visible.map((c) => c.id)
    if (selectedRows.size === pageIds.length) {
      setSelectedRows(new Set())
    } else {
      setSelectedRows(new Set(pageIds))
    }
  }

  function handleSelectRow(id: number) {
    const next = new Set(selectedRows)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelectedRows(next)
  }

  function handleAdd() {
    setEditingCustomer(null)
    setShowModal(true)
  }

  function handleEdit() {
    if (selectedRows.size !== 1) return
    const id = [...selectedRows][0]
    const c = customers.find((x) => x.id === id)
    if (!c) return
    setEditingCustomer({ ...c })
    setViewMode('edit')
    setShowModal(true)
  }

  async function handleSave(payload: { name: string; email: string; contactNo: string; consent: string }) {
    setSaving(true)
    try {
      if (editingCustomer) {
        await apiClient.customers.update(editingCustomer.id, payload)
      } else {
        await apiClient.customers.create(payload)
      }
      setShowModal(false)
      setEditingCustomer(null)
      setViewMode('default')
      setSelectedRows(new Set())
      await loadCustomers()
    } catch (err: any) {
      alert('Failed to save customer: ' + err?.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleBulkDelete() {
    if (!selectedRows.size) return
    setSaving(true)
    try {
      await apiClient.customers.bulkDelete(selectedRows)
      setShowDeleteConfirm(false)
      setSelectedRows(new Set())
      setViewMode('default')
      await loadCustomers()
    } catch (err: any) {
      alert('Delete failed: ' + err?.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 w-full max-w-[1200px] mx-auto">
      <div className="flex flex-col md:flex-row md:justify-end md:items-center gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative group">
            <button
              type="button"
              className="px-3 py-2 rounded-lg border border-heigen-primary bg-white text-heigen-primary text-sm font-semibold"
            >
              {modifiedFilter || 'Modified Date'}
            </button>
            {modifiedFilter && (
              <button
                type="button"
                onClick={() => { setModifiedFilter(null); setCurrentPage(1) }}
                className="ml-1 text-heigen-primary hover:opacity-70"
              >
                ✕
              </button>
            )}
            <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-lg border py-1 z-10 hidden group-hover:block">
              {['Today', 'Last 7 Days', 'Last 30 Days', 'This year'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => { setModifiedFilter(opt); setCurrentPage(1) }}
                  className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex h-8 w-full min-w-[280px] md:w-[374px] px-2 items-center gap-1.5 rounded-2xl border border-heigen-primary bg-white">
          <span className="text-heigen-primary">🔍</span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1) }}
            placeholder="Search by name, email, or ID"
            className="flex-1 text-heigen-primary text-sm min-w-0 outline-none bg-transparent border-0"
          />
          <button onClick={() => { setSort('id-asc'); setSearchTerm(''); setModifiedFilter(null); setCurrentPage(1) }} title="Reset">
            ↺
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-md p-6 overflow-hidden">
        <div className="relative min-h-[200px]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-10 h-10 border-4 border-gray-200 border-t-heigen-secondary rounded-full animate-spin" />
              <span className="mt-2 text-sm">Loading customers…</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div
                className={`grid gap-x-4 px-5 py-6 min-w-[680px] ${
                  viewMode === 'select'
                    ? 'grid-cols-[36px_50px_1fr_1fr_0.8fr_70px_70px_90px]'
                    : 'grid-cols-[50px_1fr_1fr_0.8fr_70px_70px_90px]'
                }`}
              >
                {viewMode === 'select' && (
                  <div className="pb-4 border-b-2 border-gray-200 flex items-center justify-center">
                    <input
                      type="checkbox"
                      checked={selectedRows.size === visible.length && visible.length > 0}
                      onChange={handleSelectAll}
                      className="w-5 h-5 rounded border-2 border-gray-700"
                    />
                  </div>
                )}
                <div className="text-gray-700 font-semibold text-sm pb-4 border-b-2 border-gray-200">ID</div>
                <div className="text-gray-700 font-semibold text-sm pb-4 border-b-2 border-gray-200">Name</div>
                <div className="text-gray-700 font-semibold text-sm pb-4 border-b-2 border-gray-200">Email</div>
                <div className="text-gray-700 font-semibold text-sm pb-4 border-b-2 border-gray-200">Contact No.</div>
                <div className="text-gray-700 font-semibold text-sm pb-4 border-b-2 border-gray-200">Consent</div>
                <div className="text-gray-700 font-semibold text-sm pb-4 border-b-2 border-gray-200">Bookings</div>
                <div className="text-gray-700 font-semibold text-sm pb-4 border-b-2 border-gray-200">Actions</div>
                {visible.map((c) => (
                  <React.Fragment key={c.id}>
                    {viewMode === 'select' && (
                      <div className="flex items-center justify-center py-3 border-b border-gray-100">
                        <input
                          type="checkbox"
                          checked={selectedRows.has(c.id)}
                          onChange={() => handleSelectRow(c.id)}
                          className="w-5 h-5 rounded border-2 border-gray-700"
                        />
                      </div>
                    )}
                    <div className="text-gray-600 text-sm py-3 border-b border-gray-100">{c.id}</div>
                    <div className="text-gray-600 text-sm py-3 border-b border-gray-100">{c.name ?? ''}</div>
                    <div className="text-gray-600 text-sm py-3 border-b border-gray-100">{c.email ?? ''}</div>
                    <div className="text-gray-600 text-sm py-3 border-b border-gray-100">{c.contactNo ?? ''}</div>
                    <div className="text-gray-600 text-sm py-3 border-b border-gray-100">{normalizeConsent(c.consent)}</div>
                    <div className="text-gray-600 text-sm py-3 border-b border-gray-100">{c.bookings ?? 0}</div>
                    <div className="py-3 border-b border-gray-100">
                      <button
                        onClick={() => navigate(`/staff/customers/${c.id}`)}
                        onMouseEnter={() => prefetchCustomerDetails(c.id)}
                        className="text-blue-600 text-sm hover:underline"
                      >
                        View Details
                      </button>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="h-px bg-gray-200 my-4" />
        <div className="flex items-center justify-between pt-4 gap-4">
          <div className="flex items-center gap-2">
            {viewMode === 'default' && (
              <>
                <button
                  onClick={() => setViewMode('select')}
                  className="h-8 min-w-[89px] flex items-center justify-center rounded-2xl bg-heigen-amber text-heigen-primary font-semibold text-xs hover:opacity-90"
                >
                  Select
                </button>
                <button
                  onClick={handleAdd}
                  className="h-8 min-w-[89px] flex items-center justify-center rounded-2xl bg-heigen-amber text-heigen-primary font-semibold text-xs hover:opacity-90"
                >
                  Add
                </button>
              </>
            )}
            {viewMode === 'select' && (
              <>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="h-8 min-w-[89px] flex items-center justify-center rounded-2xl bg-red-100 text-heigen-primary font-semibold text-xs hover:bg-red-500 hover:text-white"
                >
                  Delete
                </button>
                <button
                  onClick={handleEdit}
                  disabled={selectedRows.size !== 1}
                  className="h-8 min-w-[89px] flex items-center justify-center rounded-2xl bg-cyan-100 text-heigen-primary font-semibold text-xs disabled:opacity-50"
                >
                  Edit
                </button>
                <button
                  onClick={() => { setViewMode('default'); setSelectedRows(new Set()) }}
                  className="h-8 min-w-[89px] flex items-center justify-center rounded-2xl bg-heigen-amber text-heigen-primary font-semibold text-xs"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-600 font-semibold text-sm">Page</span>
            <select
              value={currentPage}
              onChange={(e) => setCurrentPage(Number(e.target.value))}
              className="h-8 min-w-[60px] px-3 rounded-2xl bg-amber-100 border-0 text-gray-700 font-semibold text-sm"
            >
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <span className="text-gray-600 font-semibold text-sm">of {totalPages}</span>
          </div>
        </div>
      </div>

      {showModal && (
        <CustomerModal
          key={editingCustomer?.id ?? 'new'}
          customer={editingCustomer}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditingCustomer(null); setViewMode('default') }}
          saving={saving}
        />
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-md">
            <h3 className="text-lg font-bold text-heigen-secondary mb-2">Delete Customers</h3>
            <p className="text-gray-600 mb-6">
              Delete {selectedRows.size} {selectedRows.size === 1 ? 'customer' : 'customers'}? This cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 rounded-lg bg-gray-200 text-gray-700 font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkDelete}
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

function CustomerModal({
  customer,
  onSave,
  onClose,
  saving,
}: {
  customer: Customer | null
  onSave: (p: { name: string; email: string; contactNo: string; consent: string }) => void
  onClose: () => void
  saving: boolean
}) {
  const [name, setName] = useState(customer?.name ?? '')
  const [email, setEmail] = useState(customer?.email ?? '')
  const [contactNo, setContactNo] = useState(customer?.contactNo ?? '')
  const [consent, setConsent] = useState(
    customer?.consent === true || String(customer?.consent || '').toLowerCase().includes('agree')
  )

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSave({
      name: name.trim(),
      email: email.trim(),
      contactNo: contactNo.trim(),
      consent: consent ? 'I Agree' : 'I Disagree',
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-xl p-6 max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-heigen-secondary mb-6">Customer Info</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter full name"
              className="w-full h-11 px-4 rounded-md border border-gray-300"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email"
              className="w-full h-11 px-4 rounded-md border border-gray-300"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Contact No.</label>
            <input
              type="tel"
              value={contactNo}
              onChange={(e) => setContactNo(e.target.value)}
              placeholder="Enter contact no."
              className="w-full h-11 px-4 rounded-md border border-gray-300"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="consent"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="w-4 h-4"
            />
            <label htmlFor="consent" className="text-sm text-gray-700">
              I hereby consent to Heigen Studio releasing my photos on public and social media platforms.
            </label>
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 py-2 rounded-lg bg-gray-200 font-semibold">
              Back
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2 rounded-lg bg-heigen-secondary text-white font-semibold">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
