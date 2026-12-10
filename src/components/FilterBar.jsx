import { Search } from 'lucide-react'
import { CATEGORIES } from '../data/categories'

export default function FilterBar({ query, onQueryChange, category, onCategoryChange }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search title, description, or location"
          aria-label="Search items"
          className="min-h-11 w-full rounded-md border border-line bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ink sm:h-10 sm:min-h-0"
        />
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
        <button
          type="button"
          aria-pressed={category === 'All'}
          onClick={() => onCategoryChange('All')}
          className={`min-h-11 rounded-md border px-3 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink sm:min-h-8 sm:px-2.5 ${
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
            className={`min-h-11 rounded-md border px-3 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink sm:min-h-8 sm:px-2.5 ${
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
