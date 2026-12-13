import { useCallback, useEffect, useState } from 'react'
import { BarChart2, TrendingUp, MapPin, Calendar, RefreshCw } from 'lucide-react'
import { getCategoryLabel } from '../data/categories'
import { refreshAnalytics } from '../services/api'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '')
const AREA_LABELS = {
  ACADEMIC: 'Public buildings and services',
  DINING: 'Food and dining',
  RECREATION: 'Recreation and sports',
  OUTDOOR: 'Outdoor areas',
  OTHER: 'Other areas',
  HIDDEN: 'Other / hidden groups',
}

async function fetchInsights() {
  const res = await fetch(`${API_BASE}/analytics/insights`)
  if (!res.ok) throw new Error('Failed to load insights')
  return res.json()
}

export default function Insights({ session }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [refreshMsg, setRefreshMsg] = useState(null)

  const load = useCallback(async () => {
    try { setLoading(true); setError(null); setData(await fetchInsights()) }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }, [])

  async function handleRefresh() {
    try {
      setRefreshing(true)
      setRefreshMsg(null)
      await refreshAnalytics()
      await load()
      setRefreshMsg('Warehouse refreshed successfully.')
    } catch {
      setRefreshMsg('Failed to refresh warehouse.')
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    let active = true
    let hasLoaded = false
    const updateInsights = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const result = await fetchInsights()
        if (active) {
          setData(result)
          setError(null)
          hasLoaded = true
        }
      } catch (e) {
        if (active && !hasLoaded) setError(e.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') updateInsights()
    }

    updateInsights()
    const interval = window.setInterval(refreshWhenVisible, 30_000)
    window.addEventListener('focus', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)

    return () => {
      active = false
      window.clearInterval(interval)
      window.removeEventListener('focus', refreshWhenVisible)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [])

  if (loading) return <section className="mx-auto w-full max-w-6xl"><h1 className="text-2xl font-semibold text-ink">Insights</h1><p className="mt-2 text-sm text-ink-soft">Loading analytics…</p></section>
  if (error) return <section className="mx-auto w-full max-w-6xl"><h1 className="text-2xl font-semibold text-ink">Insights</h1><p className="mt-4 text-sm text-lost" role="alert">{error}</p><button onClick={load} className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-sm text-ink hover:bg-paper"><RefreshCw size={14} />Retry</button></section>
  if (!data) return <p className="mx-auto w-full max-w-6xl text-sm text-ink-soft">No analytics are available yet. Refresh the warehouse and try again.</p>

  const totals = data.totals || {}
  const byCategory = Array.isArray(data.by_category) ? data.by_category : []
  const areaTypes = Array.isArray(data.area_types) ? data.area_types : []
  const byDay = Array.isArray(data.by_day_of_week) ? data.by_day_of_week : []
  const byMonth = Array.isArray(data.by_month) ? data.by_month : []
  const byYear = Array.isArray(data.by_year) ? data.by_year : []
  const refreshed = data.last_refreshed_at
    ? new Date(data.last_refreshed_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : null

  return <section className="mx-auto w-full max-w-6xl">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-line-strong pb-4">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">Community analytics</p>
        <h1 className="mt-1 text-2xl font-semibold leading-tight text-ink sm:text-[32px]">Insights</h1>
        <p className="mt-2 text-sm text-ink-soft">A quick view of lost and found activity in the community.</p>
      </div>
      <div className="flex flex-col items-end gap-2">
        {session?.role === 'ADMIN' && <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs text-ink hover:bg-paper disabled:opacity-50"
        >
          <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing…' : 'Refresh Data'}
        </button>}
        <p className="text-xs text-ink-soft">{refreshed ? `Updated ${refreshed}` : 'Refresh time unavailable'}</p>
        {refreshMsg && <p className={`text-xs ${refreshMsg.startsWith('Failed') ? 'text-lost' : 'text-accent'}`} role="status">{refreshMsg}</p>}
      </div>
    </div>

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard icon={BarChart2} label="Total reports" value={totals.total_reports ?? 0} />
      <StatCard icon={TrendingUp} label="Resolved rate" value={`${totals.resolved_rate_percent ?? 0}%`} />
      <StatCard icon={MapPin} label="Open reports" value={totals.open_count ?? 0} />
      <StatCard icon={Calendar} label="Resolved reports" value={totals.resolved_count ?? 0} />
    </div>

    <p className="mt-4 text-xs leading-relaxed text-ink-soft">
      Resolved rate is the share of reports marked resolved. It does not independently confirm an item was recovered.
    </p>

    <div className="mt-6 grid gap-4 lg:grid-cols-2">
      <Card title="Reports by category" subtitle="Lost and found reports">
        {byCategory.length ? <div className="space-y-4">{byCategory.map((row) => <SplitBar key={row.category_name} label={getCategoryLabel(row.category_name)} first={Number(row.lost_count)} second={Number(row.found_count)} />)}</div> : <Empty />}
      </Card>
      <Card title="Reports by area type" subtitle="Low-count groups are combined to protect privacy">
        {areaTypes.length ? <div className="space-y-4">{areaTypes.map((row) => <CountBar key={row.area_type} label={AREA_LABELS[row.area_type] || 'Other areas'} count={Number(row.report_count)} max={Math.max(...areaTypes.map((area) => Number(area.report_count)))} />)}</div> : <Empty>Not enough reports to show area trends yet.</Empty>}
      </Card>
      <Card title="Reports by day" subtitle="All weekdays shown, including zero-count days">
        {byDay.length ? <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">{byDay.map((row) => <CountBar key={row.day_of_week} label={row.day_of_week.slice(0, 3)} count={Number(row.report_count)} max={Math.max(1, ...byDay.map((day) => Number(day.report_count)))} />)}</div> : <Empty />}
      </Card>
      <Card title="Reports by month" subtitle="Report counts">
        {byMonth.length ? <div className="space-y-4">{byMonth.map((row) => <CountBar key={row.month_name} label={row.month_name} count={Number(row.report_count)} max={Math.max(...byMonth.map((month) => Number(month.report_count)))} />)}</div> : <Empty />}
      </Card>
      {byYear.length > 0 && <Card title="Reports by year" subtitle="Report counts"><div className="space-y-4">{byYear.map((row) => <CountBar key={row.year} label={String(row.year)} count={Number(row.report_count)} max={Math.max(...byYear.map((year) => Number(year.report_count)))} />)}</div></Card>}
      <Card title="About these insights" subtitle="Aggregated community data">
        <p className="text-sm leading-relaxed text-ink-soft">These summaries contain no reporter contact details or exact report locations. Area types with fewer than three reports are combined into “Other / hidden groups.” Insights update shortly after reports are added or changed.</p>
      </Card>
    </div>
  </section>
}

function StatCard({ icon: Icon, label, value }) {
  return <div className="rounded-xl border border-line bg-surface p-5"><div className="flex items-center gap-2 text-ink-soft"><Icon size={16} aria-hidden="true" /><span className="text-xs font-medium">{label}</span></div><p className="mt-3 text-3xl font-semibold tracking-tight text-ink">{value}</p></div>
}

function Card({ title, subtitle, children }) {
  return <section className="rounded-xl border border-line bg-surface p-5 sm:p-6"><div className="mb-5"><h2 className="text-base font-semibold text-ink">{title}</h2>{subtitle && <p className="mt-1 text-xs text-ink-soft">{subtitle}</p>}</div>{children}</section>
}

function CountBar({ label, count, max }) {
  const width = count === 0 ? 0 : Math.max(4, (count / max) * 100)
  return <div>
    <div className="mb-1.5 flex items-center justify-between gap-3 text-sm"><span className="truncate text-ink">{label}</span><span className="shrink-0 font-mono text-xs text-ink-soft">{count}</span></div>
    <div className="h-2 overflow-hidden rounded-full bg-elevated"><div className="h-full rounded-full bg-accent" style={{ width: `${width}%` }} /></div>
  </div>
}

function SplitBar({ label, first, second }) {
  const total = first + second
  return <div>
    <div className="mb-1.5 flex items-center justify-between gap-3 text-sm"><span className="truncate text-ink">{label}</span><span className="shrink-0 text-xs"><span className="text-lost">{first} lost</span><span className="mx-2 text-ink-soft">·</span><span className="text-found">{second} found</span></span></div>
    <div className="flex h-2 overflow-hidden rounded-full bg-elevated"><div className="h-full bg-lost" style={{ width: `${total ? (first / total) * 100 : 0}%` }} /><div className="h-full bg-found" style={{ width: `${total ? (second / total) * 100 : 0}%` }} /></div>
  </div>
}

function Empty({ children = 'No data available yet.' }) {
  return <p className="text-sm text-ink-soft">{children}</p>
}
