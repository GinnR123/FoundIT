import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Maximize2, Minimize2 } from 'lucide-react'
import Navbar from './components/Navbar'
import FilterBar from './components/FilterBar'
import ItemFeed from './components/ItemFeed'
import ItemMap from './components/ItemMap'
import ItemDetailModal from './components/ItemDetailModal'
import ReportModal from './components/ReportModal'
import AuthModal from './components/AuthModal'
import Finder from './components/Finder'
import Insights from './components/Insights'
import PoliciesModal from './components/PoliciesModal'
import OnboardingModal from './components/OnboardingModal'
import { ErrorBoundary } from './components/ErrorBoundary'
import { getItems, getSession, logoutUser } from './services/api'

const STATUS_TABS = ['All', 'Lost', 'Found', 'My Reports']

export default function App() {
  const [items, setItems] = useState([])
  const [statusTab, setStatusTab] = useState('All')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [session, setSession] = useState(getSession)
  const [selectedItemId, setSelectedItemId] = useState(null)
  const [focusItemId, setFocusItemId] = useState(null)
  const [openModal, setOpenModal] = useState(() => {
    try {
      return localStorage.getItem('foundit_onboarding_seen') ? null : 'guide'
    } catch {
      return null
    }
  }) // 'auth' | 'report' | 'guide' | 'policies' | null
  const [view, setView] = useState('feed') // 'feed' | 'finder' | 'insights'
  const [mobilePane, setMobilePane] = useState('list') // 'list' | 'map'
  const [loadError, setLoadError] = useState(null)
  const [mapExpanded, setMapExpanded] = useState(false)
  const [essentialsOnly, setEssentialsOnly] = useState(false)

  const refreshItems = useCallback(async () => {
    try {
      const latestItems = await getItems()
      setItems((current) => {
        const unchanged = current.length === latestItems.length && current.every((item, index) => {
          const latest = latestItems[index]
          return item.id === latest.id && Object.keys(latest).every((key) => item[key] === latest[key])
        })
        return unchanged ? current : latestItems
      })
      setLoadError(null)
    } catch {
      setLoadError('Could not refresh reports. The app will try again automatically.')
    }
  }, [])

  useEffect(() => {
    const initialRefreshId = window.setTimeout(refreshItems, 0)

    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refreshItems()
    }
    const intervalId = window.setInterval(refreshWhenVisible, 15_000)
    window.addEventListener('focus', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)

    return () => {
      window.clearTimeout(initialRefreshId)
      window.clearInterval(intervalId)
      window.removeEventListener('focus', refreshWhenVisible)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [refreshItems])

  useEffect(() => {
    const onKeyDown = (e) => {
      // '/' to focus search
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && !document.activeElement.isContentEditable) {
        e.preventDefault()
        document.getElementById('search-input')?.focus()
      }
      // Global Escape for topmost modal
      if (e.key === 'Escape') {
        if (mapExpanded) {
          setMapExpanded(false)
          return
        }
        if (selectedItemId) {
          setSelectedItemId(null)
          return
        }
        if (openModal) {
          setOpenModal(null)
          return
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedItemId, openModal, mapExpanded])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const ESSENTIALS = ['id', 'wallet', 'purse', 'key', 'phone', 'mobile', 'bag', 'backpack', 'laptop', 'passport', 'card']
    return items.filter((item) => {
      if (statusTab === 'Lost' && item.type !== 'LOST') return false
      if (statusTab === 'Found' && item.type !== 'FOUND') return false
      if (statusTab === 'My Reports' && (!session || Number(item.user_id) !== Number(session.id))) return false
      if (category !== 'All' && item.category !== category) return false
      if (essentialsOnly) {
        const text = `${item.title} ${item.description}`.toLowerCase()
        if (!ESSENTIALS.some(e => text.includes(e))) return false
      }
      if (q) {
        const haystack = `${item.title} ${item.description} ${item.location_name}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [items, statusTab, query, category, session, essentialsOnly])

  const hasFilters = statusTab !== 'All' || query.trim() !== '' || category !== 'All' || essentialsOnly

  function resetFilters() {
    setStatusTab('All')
    setQuery('')
    setCategory('All')
  }

  const selectedItem = useMemo(
    () => items.find((it) => it.id === selectedItemId) || null,
    [items, selectedItemId]
  )

  function handleResolved(updated) {
    setItems((list) => list.map((it) => (it.id === updated.id ? updated : it)))
    setSelectedItemId(null)
  }

  function handleUpdated(updated) {
    setItems((list) => list.map((it) => (it.id === updated.id ? updated : it)))
  }

  function handleDeleted(id) {
    setItems((list) => list.filter((it) => it.id !== id))
    setSelectedItemId(null)
  }

  function handleCreated(item) {
    setItems((list) => [item, ...list])
    setOpenModal(null)
  }

  const handleAuthChange = useCallback((next) => {
    setSession(next)
    setOpenModal(null)
  }, [])

  function handleLogout() {
    logoutUser()
    setSession(null)
  }

  const handleSelectItem = useCallback((item) => {
    setSelectedItemId(item.id)
    setFocusItemId(item.id)
  }, [])

  const clearFocus = useCallback(() => setFocusItemId(null), [])

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        session={session}
        view={view}
        onNavigate={setView}
        onOpenAuth={() => setOpenModal('auth')}
        onOpenReport={() => setOpenModal('report')}
        onOpenGuide={() => setOpenModal('guide')}
        onOpenPolicies={() => setOpenModal('policies')}
        onLogout={handleLogout}
      />

      <main className="mx-auto w-full max-w-screen-2xl flex-1 px-4 py-5 sm:px-6 lg:px-8">
        {view === 'finder' ? (
          <Finder items={items} onSelectItem={handleSelectItem} />
        ) : view === 'insights' ? (
          <Insights session={session} />
        ) : (
        <>
        <div className="mb-3 flex flex-col gap-3 border-b border-line-strong pb-3 sm:mb-5 sm:flex-row sm:items-end sm:justify-between sm:pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">Community notices</p>
            <h1 className="mt-1 text-2xl font-semibold leading-tight text-ink sm:text-[32px]">Lost &amp; Found</h1>
            <p className="mt-2 max-w-2xl text-sm text-ink-soft">Browse recent lost and found reports, or search for an item you’re trying to locate.</p>
          </div>
          <button
            type="button"
            onClick={() => setView('finder')}
            className="hidden min-h-11 w-fit items-center rounded-md border border-line bg-surface px-4 text-sm font-medium text-ink hover:bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:inline-flex"
          >
            Search reports
          </button>
        </div>
        {loadError && (
          <p className="mb-3 rounded-md border border-lost bg-lost-bg px-3 py-2 text-[13px] text-lost" role="alert">
            {loadError}
          </p>
        )}

        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,58fr)_minmax(400px,42fr)]">
          <div className={`${mobilePane === 'list' ? 'flex' : 'hidden'} min-w-0 flex-col gap-3 lg:flex`}>
            <FilterBar
              query={query}
              onQueryChange={setQuery}
              category={category}
              onCategoryChange={setCategory}
              essentialsOnly={essentialsOnly}
              onToggleEssentials={() => setEssentialsOnly(!essentialsOnly)}
            />
            <div className="flex min-w-0 items-center justify-between gap-2 border-b border-line">
              <div className="no-scrollbar flex min-w-0 flex-1 flex-nowrap overflow-x-auto overscroll-x-contain md:flex-wrap md:overflow-visible" role="tablist" aria-label="Filter by status">
                {STATUS_TABS.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={statusTab === tab}
                    onClick={() => {
                      if (tab === 'My Reports' && !session) {
                        setStatusTab(tab)
                        setOpenModal('auth')
                      } else {
                        setStatusTab(tab)
                      }
                    }}
                    className={`-mb-px min-h-11 shrink-0 whitespace-nowrap border-b-2 px-3 text-[13px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:h-8 sm:min-h-0 ${
                      statusTab === tab
                        ? 'border-accent text-ink'
                        : 'border-transparent text-ink-soft hover:text-ink'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <div className="grid h-9 shrink-0 grid-cols-2 rounded-lg border border-line bg-paper p-0.5 lg:hidden" role="group" aria-label="Choose list or map">
                <button type="button" aria-pressed={mobilePane === 'list'} onClick={() => setMobilePane('list')} className={`rounded-md px-2 text-xs font-medium ${mobilePane === 'list' ? 'bg-elevated text-ink' : 'text-ink-soft'}`}>List</button>
                <button type="button" aria-pressed={mobilePane === 'map'} onClick={() => setMobilePane('map')} className={`rounded-md px-2 text-xs font-medium ${mobilePane === 'map' ? 'bg-elevated text-ink' : 'text-ink-soft'}`}>Map</button>
              </div>
            </div>
            {statusTab === 'My Reports' && !session && (
              <div className="rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink">
                Sign in to view your reports
              </div>
            )}
            <ItemFeed
              items={filtered}
              onSelectItem={handleSelectItem}
              onResetFilters={resetFilters}
              hasFilters={hasFilters}
            />
          </div>

          <div className={mapExpanded
            ? 'fixed inset-3 z-[60] flex flex-col rounded-xl border border-line-strong bg-paper p-3 shadow-2xl sm:inset-6 sm:p-4'
            : `${mobilePane === 'map' ? 'flex' : 'hidden'} h-[62vh] min-h-[20rem] flex-col lg:sticky lg:top-20 lg:flex lg:h-[min(72vh,680px)]`}
            role={mapExpanded ? 'dialog' : undefined}
            aria-modal={mapExpanded ? 'true' : undefined}
            aria-label={mapExpanded ? 'Expanded reports map' : undefined}
          >
            {mapExpanded && (
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-1 pb-3">
                <div className="hidden min-w-0 sm:block">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-soft">Map view</p>
                  <h2 className="mt-0.5 text-base font-medium text-ink">Reports by location</h2>
                </div>
                <div className="ml-auto flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => { setMapExpanded(false); setMobilePane('list') }}
                    aria-label="Close map and return to reports"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-sm text-ink hover:bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:hidden sm:h-9 sm:min-h-0"
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    List
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapExpanded(false)}
                    aria-label="Close expanded map"
                    className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line bg-surface px-3 text-sm text-ink hover:bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-9 sm:min-h-0"
                  >
                    <Minimize2 size={15} aria-hidden="true" />
                    Close map
                  </button>
                </div>
              </div>
            )}
            <div className={`relative min-h-0 flex-1 overflow-hidden rounded-lg border border-line ${mapExpanded ? 'mt-3' : ''}`}>
              <ItemMap
                items={filtered}
                focusItemId={focusItemId}
                onFocusHandled={clearFocus}
                onSelectItem={(id) => {
                  setMapExpanded(false)
                  setSelectedItemId(id)
                }}
                expanded={mapExpanded}
                visible={mobilePane === 'map'}
              />
              {!mapExpanded && (
                <button
                  type="button"
                  onClick={() => setMobilePane('list')}
                  aria-label="Close map and return to reports"
                  title="Back to reports"
                  className="absolute left-16 top-3 z-[510] inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface/95 px-3 text-sm text-ink shadow-sm hover:bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:hidden"
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  Back to list
                </button>
              )}
              <div className="pointer-events-none absolute bottom-3 left-3 border border-line bg-surface/95 px-2 py-1 font-mono text-[10px] uppercase tracking-wide text-ink-soft">
                Map view · Select a report to focus location
              </div>
              {!mapExpanded && (
                <button
                  type="button"
                  onClick={() => setMapExpanded(true)}
                  aria-label="Expand map"
                  title="Expand map"
                  className="absolute right-3 top-3 z-[500] inline-flex h-11 w-11 items-center justify-center rounded-md border border-line bg-surface/95 text-ink shadow-sm hover:border-line-strong hover:bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-9 sm:w-9"
                >
                  <Maximize2 size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
        </>
        )}
      </main>

      <footer className="border-t border-line bg-surface pb-14 pt-3 sm:py-3">
        <div className="mx-auto max-w-screen-2xl px-4 text-[11px] text-ink-soft sm:px-6 lg:px-8">
          FoundIt Lost &amp; Found · Sign-in and contact access are limited in this pilot.
          {' '}Map data &copy; OpenStreetMap contributors.
          {' '}<button type="button" onClick={() => setOpenModal('policies')} className="ml-2 min-h-11 underline underline-offset-2 hover:text-ink">Terms &amp; Privacy</button>
        </div>
      </footer>

      {openModal === 'auth' && (
        <AuthModal onClose={() => setOpenModal(null)} onAuthChange={handleAuthChange} />
      )}
      {openModal === 'report' && (
        <ErrorBoundary>
          <ReportModal onClose={() => setOpenModal(null)} onCreated={handleCreated} />
        </ErrorBoundary>
      )}
      {openModal === 'guide' && (
        <OnboardingModal
          onClose={() => {
            try { localStorage.setItem('foundit_onboarding_seen', 'true') } catch { /* Storage may be disabled. */ }
            setOpenModal(null)
          }}
          onComplete={() => {
            try { localStorage.setItem('foundit_onboarding_seen', 'true') } catch { /* Storage may be disabled. */ }
          }}
        />
      )}
      {openModal === 'policies' && <PoliciesModal onClose={() => setOpenModal(null)} />}
      {selectedItem && (
        <ItemDetailModal
          item={selectedItem}
          session={session}
          onClose={() => setSelectedItemId(null)}
          onResolved={handleResolved}
          onUpdated={handleUpdated}
          onDeleted={handleDeleted}
          onSwitchItem={setSelectedItemId}
        />
      )}
    </div>
  )
}
