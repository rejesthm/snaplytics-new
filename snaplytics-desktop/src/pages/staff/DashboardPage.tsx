import { useEffect, useState, useCallback } from 'react'
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js'
import { Doughnut, Line, Bar } from 'react-chartjs-2'
import { apiClient } from '../../api/apiClient'
import type {
  AnalyticsDashboard,
  RiskOverview,
  BookingTrends,
  PackagePopularity,
  Recommendation,
} from '../../api/types'

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Tooltip,
  Legend
)

const CHART_COLORS = {
  teal: '#165166',
  muted: '#9BB5BC',
  amber: '#E8A838',
  purple: '#7C3AED',
  lilac: '#A78BFA',
  lavender: '#C4B5FD',
  pale: '#E8E0F5',
}

const SOURCE_META: Record<string, { label: string; color: string }> = {
  popularity: { label: 'Most Popular', color: '#9BB5BC' },
  popular_fallback: { label: 'Most Popular', color: '#9BB5BC' },
  popular_package_monthly: { label: 'Trending', color: '#E8A838' },
  popular_package_overall: { label: 'Top Booked', color: '#6BA38A' },
  personalized_by_pkg_pred: { label: 'Personalized', color: '#165166' },
  package_list_fallback: { label: 'Available', color: '#ABB7C2' },
}

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<AnalyticsDashboard | null>(null)
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)

  const loadCharts = useCallback(async () => {
    try {
      const data = await apiClient.analytics.dashboard()
      setAnalytics(data || null)
    } catch (err) {
      console.warn('[charts] analytics endpoint unavailable:', err)
      setAnalytics({
        risk_overview: { very_unlikely: 0, unlikely: 0, likely: 0, very_likely: 0, booking_rate: 0 },
        booking_trends: { labels: ['No data'], bookings: [0], revenue: [0] },
        package_popularity: { labels: ['No data'], datasets: [] },
      })
    }
  }, [])

  const loadRecs = useCallback(async () => {
    try {
      const data = await apiClient.recommendations.popular(3)
      setRecommendations(data?.recommendations || [])
    } catch (err) {
      console.warn('[dashboard] popular endpoint unavailable:', err)
      try {
        const pkgs = await apiClient.packages.list()
        const arr = Array.isArray(pkgs) ? pkgs : (pkgs as any)?.results || []
        setRecommendations(
          arr.slice(0, 3).map((p: any) => ({
            package: p,
            addons: [],
            base_price: p.promo_price || p.price || 0,
            total_price: p.promo_price || p.price || 0,
            score: 0,
            source: 'package_list_fallback',
          }))
        )
      } catch {
        setRecommendations([])
      }
    }
  }, [])

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      await apiClient.recommendations.rebuild().catch(() => {})
      await Promise.all([loadCharts(), loadRecs()])
    } finally {
      setLoading(false)
    }
  }, [loadCharts, loadRecs])

  useEffect(() => {
    setLoading(true)
    Promise.all([loadCharts(), loadRecs()]).finally(() => setLoading(false))
  }, [loadCharts, loadRecs])

  useEffect(() => {
    const handler = () => refresh()
    window.addEventListener('staff-refresh', handler)
    return () => window.removeEventListener('staff-refresh', handler)
  }, [refresh])

  const risk = analytics?.risk_overview || ({} as RiskOverview)
  const trends = analytics?.booking_trends || ({} as BookingTrends)
  const popularity = analytics?.package_popularity || ({} as PackagePopularity)

  const riskData = {
    labels: ['Very Unlikely', 'Unlikely', 'Likely', 'Very Likely'],
    datasets: [
      {
        data: [
          risk.very_unlikely || 0,
          risk.unlikely || 0,
          risk.likely || 0,
          risk.very_likely || 0,
        ],
        backgroundColor: [CHART_COLORS.purple, CHART_COLORS.lilac, CHART_COLORS.lavender, CHART_COLORS.pale],
        borderColor: '#fff',
        borderWidth: 3,
      },
    ],
  }

  const trendsData = {
    labels: trends.labels || [],
    datasets: [
      {
        label: 'Bookings',
        data: trends.bookings || [],
        borderColor: CHART_COLORS.muted,
        backgroundColor: 'rgba(155,181,188,0.12)',
        tension: 0.4,
        fill: true,
        yAxisID: 'yCount',
      },
      {
        label: 'Revenue (₱)',
        data: trends.revenue || [],
        borderColor: CHART_COLORS.amber,
        backgroundColor: 'rgba(232,168,56,0.08)',
        tension: 0.4,
        fill: false,
        yAxisID: 'yRevenue',
      },
    ],
  }

  const popularityData = {
    labels: popularity.labels || [],
    datasets: (popularity.datasets || []).map((ds) => ({
      ...ds,
      borderRadius: 4,
      borderSkipped: false,
    })),
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        <div className="bg-white rounded-[20px] shadow-md p-4 lg:p-6">
          <h3 className="font-bold text-heigen-secondary mb-4">GENERAL RISK OVERVIEW</h3>
          {loading && !analytics ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-10 h-10 border-4 border-gray-200 border-t-heigen-secondary rounded-full animate-spin" />
              <span className="mt-2 text-heigen-secondary text-sm">Loading…</span>
            </div>
          ) : (
            <>
              <div className="flex justify-center py-4">
                <div className="chart-container w-[250px]">
                  <Doughnut
                    data={riskData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      cutout: '68%',
                      plugins: { legend: { display: false } },
                    }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                {['very_unlikely', 'unlikely', 'likely', 'very_likely'].map((k, i) => (
                  <div key={k} className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ background: riskData.datasets[0].backgroundColor[i] }}
                    />
                    <span className="text-xs text-gray-600">
                      {riskData.labels[i]}
                    </span>
                    <span className="text-xs font-bold ml-auto">
                      {(risk as any)[k] ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="bg-white rounded-[20px] shadow-md p-4 lg:p-6">
          <h3 className="font-bold text-heigen-secondary mb-4">BOOKING TRENDS</h3>
          {loading && !analytics ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-10 h-10 border-4 border-gray-200 border-t-heigen-secondary rounded-full animate-spin" />
            </div>
          ) : (
            <div className="chart-container">
              <Line
                data={trendsData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  interaction: { mode: 'index', intersect: false },
                  scales: {
                    yCount: { type: 'linear', position: 'left', beginAtZero: true },
                    yRevenue: { type: 'linear', position: 'right', beginAtZero: true },
                  },
                }}
              />
            </div>
          )}
        </div>

        <div className="bg-white rounded-[20px] shadow-md p-4 lg:p-6 lg:col-span-2">
          <h3 className="font-bold text-heigen-secondary mb-4">PACKAGE POPULARITY</h3>
          {loading && !analytics ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-10 h-10 border-4 border-gray-200 border-t-heigen-secondary rounded-full animate-spin" />
            </div>
          ) : (
            <div className="chart-container" style={{ maxHeight: 350 }}>
              <Bar
                data={popularityData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: 'bottom' } },
                  scales: { y: { beginAtZero: true } },
                }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h2 className="font-bold text-[14px] sm:text-[16px] text-gray-700">PACKAGE RECOMMENDATION</h2>
          <button
            onClick={refresh}
            disabled={loading}
            className="flex items-center gap-2 px-4 h-[30px] bg-white rounded-[20px] shadow hover:bg-gray-50 transition-colors text-heigen-secondary font-semibold text-xs"
          >
            Refresh
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
          {loading && !recommendations.length ? (
            <div className="col-span-full flex flex-col items-center justify-center py-12">
              <div className="w-10 h-10 border-4 border-gray-200 border-t-heigen-secondary rounded-full animate-spin" />
              <span className="mt-2 text-heigen-secondary text-sm">Loading recommendations…</span>
            </div>
          ) : !recommendations.length ? (
            <div className="col-span-full bg-white rounded-[20px] shadow p-6 flex items-center justify-center min-h-[160px]">
              <div className="text-center">
                <div className="text-3xl mb-2">📊</div>
                <p className="text-gray-500 text-sm font-semibold">No booking data yet.</p>
                <p className="text-gray-400 text-xs mt-1">Add bookings via the Survey Form and hit Refresh.</p>
              </div>
            </div>
          ) : (
            recommendations.slice(0, 3).map((rec, i) => {
              const pkg = rec.package || {}
              const pkgName = pkg.name || rec.package_name || `Package #${rec.package_id}`
              const category = pkg.category || rec.category || ''
              const basePrice = rec.base_price ?? rec.price ?? 0
              const origPrice = pkg.price ?? basePrice
              const meta = SOURCE_META[rec.source || ''] || SOURCE_META.popularity
              return (
                <div
                  key={i}
                  className="bg-white rounded-[20px] shadow overflow-hidden flex flex-col"
                >
                  <div className="p-4 bg-white border-b border-gray-100 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-heigen-secondary truncate">{pkgName}</h3>
                      {category && (
                        <div className="text-xs font-bold text-heigen-accent uppercase tracking-wider">
                          {category}
                        </div>
                      )}
                    </div>
                    <span
                      className="text-[9px] font-bold px-2 py-1 rounded-full"
                      style={{ color: meta.color, background: meta.color + '1A' }}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <div className="p-4 bg-gradient-to-br from-amber-50 to-amber-100/50 flex-1">
                    <div className="text-xl font-extrabold text-heigen-secondary">
                      ₱{Number(origPrice).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
