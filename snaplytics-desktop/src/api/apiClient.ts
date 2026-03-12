import type {
  Customer,
  Booking,
  Package,
  Addon,
  Coupon,
  AnalyticsDashboard,
  PopularRecommendationsResponse,
  PaginatedCustomersResponse,
} from './types'

const REQUEST_TIMEOUT_MS = 10000

function getApiBase(): string {
  return (typeof window !== 'undefined' && (window as any).API_BASE)
    ? (window as any).API_BASE
    : 'http://127.0.0.1:8000/api'
}

async function _request<T>(method: string, path: string, body: unknown = null): Promise<T | null> {
  const opts: RequestInit = {
    method,
    headers: { 'Content-Type': 'application/json' },
  }
  if (body !== null) opts.body = JSON.stringify(body)

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  opts.signal = controller.signal

  let res: Response
  try {
    res = await fetch(`${getApiBase()}${path}`, opts)
  } catch (err: any) {
    clearTimeout(timeoutId)
    const msg =
      err?.name === 'AbortError'
        ? 'Request timed out. Is the Django server running?'
        : err?.message || 'Network error'
    throw new Error(msg)
  }
  clearTimeout(timeoutId)

  if (!res.ok) {
    let detail = res.statusText
    try {
      const err = await res.json()
      detail = (err as any).detail || (err as any).message || JSON.stringify(err)
    } catch {
      try {
        const text = await res.text()
        if (text?.trim()) detail = text.trim().slice(0, 600)
      } catch {}
    }
    throw new Error(`[${method} ${path}] ${res.status}: ${detail}`)
  }
  return res.status === 204 ? null : res.json()
}

function _unwrap(data: any): any {
  if (data && !Array.isArray(data) && Array.isArray(data.results)) {
    return data.results
  }
  return data
}

const http = {
  get: <T>(path: string) => _request<T>('GET', path).then((d) => _unwrap(d) as T),
  post: <T>(path: string, body: unknown) => _request<T>('POST', path, body),
  put: <T>(path: string, body: unknown) => _request<T>('PUT', path, body),
  patch: <T>(path: string, body: unknown) => _request<T>('PATCH', path, body),
  delete: (path: string) => _request('DELETE', path),
}

export const apiClient = {
  customers: {
    listAll: () => http.get<Customer[]>('/customers/all/'),
    listPaginated: (params: {
      page: number
      page_size?: number
      search?: string
      modified?: string | null
      sort?: string
    }) => {
      const sp = new URLSearchParams()
      sp.set('page', String(params.page))
      sp.set('page_size', String(params.page_size ?? 15))
      if (params.search) sp.set('search', params.search)
      if (params.modified) sp.set('modified', params.modified)
      if (params.sort) sp.set('sort', params.sort)
      return _request<PaginatedCustomersResponse>(
        'GET',
        `/customers/all/?${sp.toString()}`
      ) as Promise<PaginatedCustomersResponse>
    },
    get: (id: number) => http.get<Customer>(`/customers/${id}/`),
    create: (data: Partial<Customer>) => http.post<Customer>('/customers/', data),
    update: (id: number, data: Partial<Customer>) => http.put<Customer>(`/customers/${id}/`, data),
    remove: (id: number) => http.delete(`/customers/${id}/`),
    bulkDelete: (ids: Iterable<number>) =>
      http.post('/customers/bulk-delete/', { ids: [...ids] }),
  },

  bookings: {
    listForCustomer: (cid: number) => http.get<Booking[]>(`/customers/${cid}/bookings/`),
    listPendingOngoing: () => http.get<Booking[]>('/bookings/?status=Pending,Ongoing'),
    create: (cid: number, data: unknown) =>
      http.post<Booking>(`/customers/${cid}/bookings/`, data),
    update: (cid: number, bid: number, data: unknown) =>
      http.put<Booking>(`/customers/${cid}/bookings/${bid}/`, data),
    updateStatus: (bid: number, session_status: string) =>
      http.patch(`/bookings/${bid}/status/`, { session_status }),
    remove: (cid: number, bid: number) => http.delete(`/customers/${cid}/bookings/${bid}/`),
    removeById: (bid: number) => http.delete(`/bookings/${bid}/`),
  },

  packages: {
    list: (params?: { category?: string }) => {
      const qs = params?.category ? `?category=${encodeURIComponent(params.category)}` : ''
      return http.get<Package[]>(`/packages/${qs}`)
    },
    get: (id: number) => _request<Package>('GET', `/packages/${id}/`),
    create: (data: Partial<Package>) => http.post<Package>('/packages/', data),
    update: (id: number, data: Partial<Package>) => http.put<Package>(`/packages/${id}/`, data),
    patch: (id: number, data: Partial<Package>) =>
      http.patch<Package>(`/packages/${id}/`, data),
    remove: (id: number) => http.delete(`/packages/${id}/`),
  },

  addons: {
    list: () => http.get<Addon[]>('/addons/'),
    create: (data: Partial<Addon>) => http.post<Addon>('/addons/', data),
    update: (id: number, data: Partial<Addon>) => http.put<Addon>(`/addons/${id}/`, data),
    patch: (id: number, data: Partial<Addon>) => http.patch<Addon>(`/addons/${id}/`, data),
    remove: (id: number) => http.delete(`/addons/${id}/`),
  },

  categories: {
    list: () => http.get<any[]>('/categories/'),
    create: (data: { name: string; image_url?: string }) =>
      http.post('/categories/', data),
    update: (id: number, data: { name?: string; image_url?: string }) =>
      http.patch(`/categories/${id}/`, data),
    remove: (id: number) => http.delete(`/categories/${id}/`),
  },

  analytics: {
    dashboard: () => _request<AnalyticsDashboard>('GET', '/analytics/dashboard/'),
    modelMetrics: () => _request('GET', '/analytics/model-metrics/'),
    recomputeRecommendationMetrics: () =>
      _request('POST', '/analytics/model-metrics/recompute-recommendation/', {}),
  },

  recommendations: {
    popular: (k = 3) =>
      _request<PopularRecommendationsResponse>('GET', `/recommendations/popular/?k=${k}`),
    forCustomer: (customerId: number, k = 3) =>
      _request('GET', `/recommendations/${customerId}/?k=${k}`),
    rebuild: () => _request('POST', '/recommendations/rebuild/', {}),
  },

  renewal: {
    forCustomer: (customerId: number) => _request('GET', `/renewal/${customerId}/`),
  },

  coupons: {
    list: () => http.get<Coupon[]>('/coupons/'),
    get: (id: number) => http.get<Coupon>(`/coupons/${id}/`),
    create: (data: Partial<Coupon>) => http.post<Coupon>('/coupons/', data),
    update: (id: number, data: Partial<Coupon>) => http.put<Coupon>(`/coupons/${id}/`, data),
    remove: (id: number) => http.delete(`/coupons/${id}/`),
    send: (id: number, customerIds: number[]) =>
      _request<{ sent: number; skipped: number }>('POST', `/coupons/${id}/send/`, {
        customer_ids: customerIds,
      }),
    sent: (id: number, params?: { page?: number; page_size?: number }) => {
      const sp = new URLSearchParams()
      sp.set('page', String(params?.page ?? 1))
      sp.set('page_size', String(params?.page_size ?? 15))
      return _request<{ count: number; results: any[]; page: number; page_size: number }>(
        'GET',
        `/coupons/${id}/sent/?${sp.toString()}`
      )
    },
  },
}
