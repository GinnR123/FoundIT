import { useCallback, useEffect, useState } from 'react'
import { BarChart2, TrendingUp, MapPin, Calendar, RefreshCw } from 'lucide-react'

const API_BASE = 'http://localhost:5000/api'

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
    try {
      setLoading(true)
      setError(null)
      setData(await fetchInsights())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchInsights()
      .then((result) => { if (active) setData(result) })
      .catch((e) => { if (active) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  if (loading) {
    return (
      <section className="mx-auto w-full max-w-3xl">
        <h1 className="text-2xl font-semibold leading-tight text-ink">Insights</h1>
        <p className="mt-2 text-sm text-ink-soft">Loading analytics…</p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="mx-auto w-full max-w-3xl">
        <h1 className="text-2xl font-semibold leading-tight text-ink">Insights</h1>
        <p className="mt-4 text-sm text-lost" role="alert">{error}</p>
        <button onClick={() => load()} className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-sm text-ink hover:bg-paper">
          <RefreshCw size={14} /> Retry
        </button>
      </section>
    )
  }

  if (!data) {
    return <p className="mx-auto w-full max-w-3xl text-sm text-ink-soft">No analytics are available yet. Refresh the warehouse and try again.</p>
  }

  const { totals, by_category, top_locations, by_day_of_week } = data
  const total = totals?.total_reports ?? 0
  const open = totals?.open_count ?? 0
  const resolved = totals?.resolved_count ?? 0
  const recovery = totals?.recovery_rate_percent ?? 0

  return (
    <section className="mx-auto w-full max-w-3xl">
      <div className="mb-6 border-b border-line-strong pb-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">Community analytics</p>
        <h1 className="mt-1 text-2xl font-semibold leading-tight text-ink sm:text-[30px]">Insights</h1>
        <p className="mt-2 text-sm text-ink-soft">Aggregated metrics from the data warehouse. Run the backend ETL job to refresh these figures; this page does not show an exact refresh time.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={BarChart2} label="Total Reports" value={total} />
        <StatCard icon={TrendingUp} label="Recovery Rate" value={`${recovery}%`} />
        <StatCard icon={MapPin} label="Open Items" value={open} />
        <StatCard icon={Calendar} label="Resolved" value={resolved} />
      </div>

      <p className="mt-4 rounded-md border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-ink-soft">
        <strong className="font-medium text-ink">How to read these figures:</strong> OPEN reports are still active. RESOLVED reports have been marked resolved in the system; this status does not separately track whether an item was recovered or claimed. Recovery rate is the percentage of reports marked resolved out of all reports in the warehouse.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card title="By Category" subtitle="Lost vs Found counts">
          {by_category.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-ink-soft">
                  <th className="pb-2">Category</th>
                  <th className="pb-2 text-right">Lost</th>
                  <th className="pb-2 text-right">Found</th>
                </tr>
              </thead>
              <tbody>
                {by_category.map((c) => (
                  <tr key={c.category_name} className="border-b border-line/50">
                    <td className="py-2 text-ink">{c.category_name}</td>
                    <td className="py-2 text-right text-lost">{c.lost_count}</td>
                    <td className="py-2 text-right text-ink">{c.found_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-ink-soft">No category data.</p>
          )}
        </Card>

        <Card title="Top 5 Locations" subtitle="Most reported locations">
          {top_locations.length ? (
            <ul className="space-y-2">
              {top_locations.map((l, i) => (
                <li key={l.location_name} className="flex items-center justify-between text-sm">
                  <span className="text-ink">{i + 1}. {l.location_name}</span>
                  <span className="font-mono text-ink-soft">{l.report_count} reports</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-soft">No location data.</p>
          )}
        </Card>

        <Card title="Reports by Day of Week" subtitle="Peak reporting days">
          {by_day_of_week.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-ink-soft">
                  <th className="pb-2">Day</th>
                  <th className="pb-2 text-right">Reports</th>
                </tr>
              </thead>
              <tbody>
                {by_day_of_week.map((d) => (
                  <tr key={d.day_of_week} className="border-b border-line/50">
                    <td className="py-2 text-ink">{d.day_of_week}</td>
                    <td className="py-2 text-right font-mono text-ink-soft">{d.report_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-ink-soft">No day-of-week data.</p>
          )}
        </Card>

        <Card title="About This Data" subtitle="Data warehouse refresh">
          <p className="text-sm text-ink-soft space-y-2">
            Metrics are computed from the <code className="font-mono">dw_</code> star-schema tables in MySQL.
            Run <code className="font-mono">npm run etl</code> in the backend to refresh after new reports.
            Recovery rate = resolved ÷ total reports.
          </p>
        </Card>
      </div>
    </section>
  )
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-md border border-line bg-surface p-4">
      <div className="flex items-center gap-2">
        <Icon size={18} className="text-ink-soft" aria-hidden="true" />
        <span className="text-[12px] font-medium text-ink-soft">{label}</span>
      </div>
      <p className="mt-1 text-2xl font-semibold text-ink">{value}</p>
    </div>
  )
}

function Card({ title, subtitle, children }) {
  return (
    <div className="rounded-md border border-line bg-surface p-4">
      <div className="mb-3">
        <h2 className="text-[13px] font-semibold text-ink">{title}</h2>
        {subtitle && <p className="text-[11px] text-ink-soft">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}
