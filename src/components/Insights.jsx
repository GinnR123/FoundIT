import { useCallback, useEffect, useState } from 'react'
import { BarChart2, TrendingUp, MapPin, Calendar, RefreshCw } from 'lucide-react'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '')

async function fetchInsights() {
  const res = await fetch(`${API_BASE}/analytics/insights`)
  if (!res.ok) throw new Error('Failed to load insights')
  return res.json()
}

export default function Insights() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const load = useCallback(async () => {
    try { setLoading(true); setError(null); setData(await fetchInsights()) }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    let active = true
    fetchInsights().then((result) => { if (active) setData(result) })
      .catch((e) => { if (active) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  if (loading) return <section className="mx-auto w-full max-w-3xl"><h1 className="text-2xl font-semibold text-ink">Insights</h1><p className="mt-2 text-sm text-ink-soft">Loading analytics…</p></section>
  if (error) return <section className="mx-auto w-full max-w-3xl"><h1 className="text-2xl font-semibold text-ink">Insights</h1><p className="mt-4 text-sm text-lost" role="alert">{error}</p><button onClick={load} className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-sm text-ink hover:bg-paper"><RefreshCw size={14} />Retry</button></section>
  if (!data) return <p className="mx-auto w-full max-w-3xl text-sm text-ink-soft">No analytics are available yet. Refresh the warehouse and try again.</p>

  const totals = data.totals || {}
  const by_category = Array.isArray(data.by_category) ? data.by_category : []
  const top_locations = Array.isArray(data.top_locations) ? data.top_locations.slice(0, 5) : []
  const by_day_of_week = Array.isArray(data.by_day_of_week) ? data.by_day_of_week : []
  const by_month = Array.isArray(data.by_month) ? data.by_month : []
  const by_year = Array.isArray(data.by_year) ? data.by_year : []
  const refreshed = data.last_refreshed_at
    ? new Date(data.last_refreshed_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : null

  return <section className="mx-auto w-full max-w-3xl">
    <div className="mb-6 border-b border-line-strong pb-3">
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">Community analytics</p>
      <h1 className="mt-1 text-2xl font-semibold leading-tight text-ink sm:text-[30px]">Insights</h1>
      <p className="mt-2 text-sm text-ink-soft">Aggregated report counts and trends from the data warehouse.</p>
      <p className="mt-1 text-[12px] text-ink-soft">{refreshed ? `Warehouse last refreshed ${refreshed}.` : 'The warehouse has not recorded a refresh time yet.'}</p>
    </div>

    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard icon={BarChart2} label="Total Reports" value={totals.total_reports ?? 0} />
      <StatCard icon={TrendingUp} label="Recovery Rate" value={`${totals.recovery_rate_percent ?? 0}%`} />
      <StatCard icon={MapPin} label="Open Items" value={totals.open_count ?? 0} />
      <StatCard icon={Calendar} label="Resolved" value={totals.resolved_count ?? 0} />
    </div>

    <p className="mt-4 rounded-md border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-ink-soft">
      <strong className="font-medium text-ink">Definitions:</strong> OPEN reports are active. RESOLVED reports have been marked resolved; this status does not separately verify recovery. Recovery rate = resolved reports ÷ all reports × 100.
    </p>

    <div className="mt-6 grid gap-4 md:grid-cols-2">
      <Card title="By Category" subtitle="Lost vs Found report counts">
        {by_category.length ? <table className="w-full text-sm"><thead><tr className="border-b border-line text-left text-ink-soft"><th className="pb-2">Category</th><th className="pb-2 text-right">Lost</th><th className="pb-2 text-right">Found</th></tr></thead><tbody>{by_category.map((c) => <tr key={c.category_name} className="border-b border-line/50"><td className="py-2 text-ink">{c.category_name}</td><td className="py-2 text-right text-lost">{c.lost_count}</td><td className="py-2 text-right text-ink">{c.found_count}</td></tr>)}</tbody></table> : <p className="text-sm text-ink-soft">No category data.</p>}
      </Card>
      <Card title="Top 5 Locations" subtitle="Most reported locations">
        {top_locations.length ? <ul className="space-y-2">{top_locations.map((l, i) => <li key={l.location_name} className="flex items-center justify-between gap-3 text-sm"><span className="min-w-0 truncate text-ink">{i + 1}. {l.location_name}</span><span className="shrink-0 font-mono text-ink-soft">{l.report_count} reports</span></li>)}</ul> : <p className="text-sm text-ink-soft">No location data.</p>}
      </Card>
      <CountTable title="Reports by Day of Week" label="Day" rows={by_day_of_week} nameKey="day_of_week" />
      {by_month.length > 0 && <CountTable title="Reports by Month" label="Month" rows={by_month} nameKey="month_name" />}
      {by_year.length > 0 && <CountTable title="Reports by Year" label="Year" rows={by_year} nameKey="year" />}
      <Card title="About This Data" subtitle="Data warehouse refresh">
        <p className="text-sm leading-relaxed text-ink-soft">Metrics use generalized warehouse aggregates and contain no reporter contact details. Run <code className="font-mono">npm run etl</code> in the backend to refresh after new reports.</p>
      </Card>
    </div>
  </section>
}

function CountTable({ title, label, rows, nameKey }) {
  return <Card title={title} subtitle="Report counts">
    {rows.length ? <table className="w-full text-sm"><thead><tr className="border-b border-line text-left text-ink-soft"><th className="pb-2">{label}</th><th className="pb-2 text-right">Reports</th></tr></thead><tbody>{rows.map((row) => <tr key={row[nameKey]} className="border-b border-line/50"><td className="py-2 text-ink">{row[nameKey]}</td><td className="py-2 text-right font-mono text-ink-soft">{row.report_count}</td></tr>)}</tbody></table> : <p className="text-sm text-ink-soft">No data.</p>}
  </Card>
}

function StatCard({ icon: Icon, label, value }) {
  return <div className="rounded-md border border-line bg-surface p-4"><div className="flex items-center gap-2"><Icon size={18} className="text-ink-soft" aria-hidden="true" /><span className="text-[12px] font-medium text-ink-soft">{label}</span></div><p className="mt-1 text-2xl font-semibold text-ink">{value}</p></div>
}

function Card({ title, subtitle, children }) {
  return <div className="rounded-md border border-line bg-surface p-4"><div className="mb-3"><h2 className="text-[13px] font-semibold text-ink">{title}</h2>{subtitle && <p className="text-[11px] text-ink-soft">{subtitle}</p>}</div>{children}</div>
}
