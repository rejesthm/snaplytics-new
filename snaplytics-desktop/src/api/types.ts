export interface User {
  id: number
  name: string
  email: string
  role: string
}

export interface Customer {
  id: number
  name?: string
  email?: string
  contactNo?: string
  consent?: boolean | string
  bookings?: number
  updatedAt?: string
}

export interface Booking {
  id: number
  customer_name?: string
  customer_email?: string
  customer_contact?: string
  session_status?: string
  session_date?: string
  preferred_date?: string
  date?: string
  created_at?: string
  type?: string
  category_name?: string
  packageName?: string
  packagePrice?: number
  subtotal?: number
  discount?: number
  total?: number
  addons?: Array<{ name: string; price?: number; quantity?: number }>
  gcash_payment?: number | null
  cash_payment?: number | null
}

export interface Package {
  id: number
  name?: string
  description?: string
  price?: number
  promo_price?: number
  promo_price_condition?: string
  category?: string
  image_url?: string
  inclusions?: string[]
  freebies?: string[]
  included_portraits?: number
}

export interface Addon {
  id: number
  name?: string
  description?: string
  price?: number
  category?: string
}

export interface Category {
  id: number | null
  name: string
  image?: string
  image_url?: string
  packageCount?: number
}

export interface Recommendation {
  package_id?: number
  package?: Package
  package_name?: string
  category?: string
  addons?: Addon[]
  base_price?: number
  total_price?: number
  price?: number
  score?: number
  source?: string
}

export interface RiskOverview {
  very_unlikely?: number
  unlikely?: number
  likely?: number
  very_likely?: number
  booking_rate?: number
}

export interface BookingTrends {
  labels?: string[]
  bookings?: number[]
  revenue?: number[]
}

export interface PackagePopularity {
  labels?: string[]
  datasets?: Array<{ label?: string; data?: number[] }>
}

export interface AnalyticsDashboard {
  risk_overview?: RiskOverview
  booking_trends?: BookingTrends
  package_popularity?: PackagePopularity
}

export interface PopularRecommendationsResponse {
  recommendations?: Recommendation[]
  count?: number
  generated_at?: string
}

export interface PaginatedCustomersResponse {
  count: number
  results: Customer[]
  page: number
  page_size: number
}

export interface Coupon {
  id: number
  code: string
  description?: string
  discount_type: 'percent' | 'fixed'
  discount_value: number
  use_limit: number
  expires_at?: string
  created_at?: string
  last_updated?: string
  sent_count?: number
}

export interface CouponSent {
  id: number
  customer_id: number
  customer_name?: string
  sent_at: string
  used_at?: string
}
