import { Search, Sparkles } from 'lucide-react'
import { CATEGORIES } from '../data/categories'

export default function FilterBar({ query, onQueryChange, category, onCategoryChange, essentialsOnly, onToggleEssentials }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
          <input
            id="search-input"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search /"
            aria-label="Search items"
            className="min-h-11 w-full rounded-md border border-line bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ink sm:h-10 sm:min-h-0"
          />
        </div>
        <button
          type="button"
          aria-pressed={essentialsOnly}
          onClick={onToggleEssentials}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink sm:min-h-10 sm:px-3 ${
            essentialsOnly
              ? 'border-accent bg-accent/10 text-accent'
              : 'border-line bg-surface text-ink-soft hover:border-line-strong'
          }`}
        >
          <Sparkles size={14} /> Essentials Only
        </button>
      </div>
      <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto overscroll-x-contain md:flex-wrap md:overflow-visible" role="group" aria-label="Filter by category">
        <button
          type="button"
          aria-pressed={category === 'All'}
          onClick={() => onCategoryChange('All')}
          className={`min-h-11 shrink-0 whitespace-nowrap rounded-md border px-3 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink sm:min-h-8 sm:px-2.5 ${
            category === 'All'
              ? 'border-line-strong bg-elevated text-ink'
              : 'border-line bg-surface text-ink-soft hover:border-line-strong'
          }`}
        >
          All
        </button>
        {CATEGORIES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={category === value}
            onClick={() => onCategoryChange(value)}
            className={`min-h-11 shrink-0 whitespace-nowrap rounded-md border px-3 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink sm:min-h-8 sm:px-2.5 ${
              category === value
                ? 'border-line-strong bg-elevated text-ink'
                : 'border-line bg-surface text-ink-soft hover:border-line-strong'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
