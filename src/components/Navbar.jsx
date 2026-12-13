import { HelpCircle, LogIn, LogOut, Plus, ShieldCheck, UserRound } from 'lucide-react'

export default function Navbar({ session, view, onNavigate, onOpenAuth, onOpenReport, onOpenGuide, onOpenPolicies, onLogout }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex min-h-16 max-w-screen-2xl flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 sm:gap-4 sm:px-6 sm:py-2 lg:px-8 xl:flex-nowrap xl:py-0">
        <div className="flex shrink-0 items-center gap-2.5">
          <svg viewBox="0 0 32 32" className="h-7 w-7 text-accent" fill="none" aria-hidden="true">
            <path d="M16 2.75 27.25 8.9v9.2L16 25.25 4.75 18.1V8.9L16 2.75Z" stroke="currentColor" strokeWidth="1.5" />
            <path d="M11 20V11h8M11 15h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
            <circle cx="22.5" cy="21.5" r="3.25" fill="#1c1c1e" stroke="currentColor" strokeWidth="1.5" />
            <path d="m25 24 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="font-heading text-xl font-semibold tracking-tight text-ink">FoundIt</span>
          <span className="hidden text-[13px] text-ink-soft sm:inline">Community Lost &amp; Found</span>
        </div>

        <span aria-hidden="true" className="hidden h-5 w-px bg-line-strong xl:block" />
        <nav className="order-3 flex w-full flex-none justify-center gap-1 xl:order-none xl:w-auto xl:flex-1 xl:justify-center" aria-label="Main">
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            aria-current={view === 'feed' ? 'page' : undefined}
            className={`-mb-px min-h-11 whitespace-nowrap border-b-2 px-3 text-[13px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:h-16 sm:px-3 sm:text-sm ${
              view === 'feed' ? 'border-accent text-ink' : 'border-transparent text-ink-soft hover:text-ink'
            }`}
          >
            Lost &amp; Found
          </button>
          <button
            type="button"
            onClick={() => onNavigate('finder')}
            aria-current={view === 'finder' ? 'page' : undefined}
            className={`-mb-px min-h-11 whitespace-nowrap border-b-2 px-3 text-[13px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:h-16 sm:px-3 sm:text-sm ${
              view === 'finder' ? 'border-accent text-ink' : 'border-transparent text-ink-soft hover:text-ink'
            }`}
          >
            Finder
          </button>
          <button
            type="button"
            onClick={() => onNavigate('insights')}
            aria-current={view === 'insights' ? 'page' : undefined}
            className={`-mb-px min-h-11 whitespace-nowrap border-b-2 px-3 text-[13px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:h-16 sm:px-3 sm:text-sm ${
              view === 'insights' ? 'border-accent text-ink' : 'border-transparent text-ink-soft hover:text-ink'
            }`}
          >
            Insights
          </button>
        </nav>

        <div className="order-2 ml-auto flex shrink-0 items-center gap-2 xl:order-none xl:ml-0">
          <div className="hidden h-9 items-center gap-1 lg:flex">
            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              aria-label="How it works"
            >
              <HelpCircle size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenPolicies}
              className="inline-flex h-9 items-center whitespace-nowrap rounded-md px-2.5 text-sm leading-none text-ink-soft hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Terms &amp; Privacy
            </button>
          </div>
          <span aria-hidden="true" className="hidden h-5 w-px bg-line-strong xl:block" />
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-paper hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:hidden"
              aria-label="How it works"
              title="How it works"
            >
              <HelpCircle size={18} aria-hidden="true" />
            </button>
            {session ? (
              <>
                <span
                  aria-label={`Signed in as ${session.full_name}`}
                  title={`Signed in as ${session.full_name}`}
                  className="hidden h-9 max-w-40 items-center gap-2 truncate rounded-md border border-line bg-paper px-2.5 text-xs text-ink sm:flex"
                >
                  {session.role === 'admin' && <ShieldCheck size={13} aria-hidden="true" />}
                  <UserRound size={14} aria-hidden="true" className="shrink-0 text-ink-soft" />
                  <span className="truncate font-medium">{session.full_name}</span>
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-sm text-ink hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:h-9 sm:min-h-0"
                >
                  <LogOut size={15} aria-hidden="true" />
                  Log out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-sm text-ink hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:h-9 sm:min-h-0"
              >
                <LogIn size={15} aria-hidden="true" />
                Sign in
              </button>
            )}
            <button
              type="button"
              onClick={onOpenReport}
              aria-label="Report an item"
              title="Report an item"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-accent px-3 text-sm font-medium text-black hover:bg-[#d6c9b2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-9 sm:min-h-0"
            >
              <Plus size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Report Item</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
