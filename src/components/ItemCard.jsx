import { MapPin } from 'lucide-react'
import { formatRelativeTime } from '../utils/time'

const TYPE_STYLES = {
  LOST: 'bg-lost-bg text-lost',
  FOUND: 'bg-found-bg text-found',
  RESOLVED: 'bg-resolved-bg text-resolved',
}

export function StatusBadge({ type, status }) {
  const label = status === 'RESOLVED' ? 'RESOLVED' : type
  return (
    <span className={`inline-flex h-5 items-center rounded px-1.5 text-[11px] font-semibold tracking-wide ${TYPE_STYLES[label] || TYPE_STYLES.RESOLVED}`}>
      {label}
    </span>
  )
}

export default function ItemCard({ item, onClick, variant = 'row' }) {
  const muted = item.status === 'RESOLVED'
  const cardStyle = variant === 'card'
    ? 'border border-line hover:border-ink'
    : 'border-b border-line last:border-b-0'
  return (
    <article className={`${cardStyle} bg-surface ${muted ? 'opacity-60' : ''}`}>
      <div className="flex items-stretch">
      <button
        type="button"
        onClick={() => onClick(item)}
        className="min-w-0 flex-1 px-4 py-3 text-left hover:bg-paper focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-accent"
      >
      <div className="flex items-center gap-2">
        <StatusBadge type={item.type} status={item.status} />
        {item.matched_item_id != null && (
          <span
            className="inline-flex h-5 items-center rounded border border-dashed border-line-strong px-1.5 text-[11px] text-ink-soft"
            title="Suggested match based on report details; review it before following up."
          >
            Possible Match #{item.matched_item_id}
          </span>
        )}
        <span className="ml-auto shrink-0 font-mono text-[11px] text-ink-soft" title={new Date(item.created_at).toLocaleString()}>
          {formatRelativeTime(item.created_at)}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h3 className={`line-clamp-2 text-base font-medium leading-snug ${muted ? 'text-ink-soft line-through decoration-line-strong' : 'text-ink'}`}>
            {item.title}
          </h3>
          <p className="mt-1 line-clamp-1 text-sm text-ink-soft">{item.description}</p>
          <div className="mt-1 flex min-w-0 items-center gap-1 text-[12px] text-ink-soft">
            <MapPin size={12} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{item.location_name || 'No location given'}</span>
            <span className="text-line-strong">·</span>
            <span className="shrink-0">{item.category}</span>
          </div>
        </div>
      </div>
      </button>
      {item.image_url && (
        <button type="button" onClick={() => onClick(item)} aria-label={`Open report and photo of ${item.title}`} className="mr-4 self-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent">
          <img src={item.image_url} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-sm border border-line object-cover sm:h-20 sm:w-20" />
        </button>
      )}
      </div>
    </article>
  )
}
