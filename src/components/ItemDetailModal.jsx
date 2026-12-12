import { useEffect, useState } from 'react'
import { CheckCircle2, MapPin, ShieldAlert, ImageOff, Pencil, Trash2, X } from 'lucide-react'
import Modal from './Modal'
import EditReportModal from './EditReportModal'
import { deleteItem, getPossibleMatches, resolveItem } from '../services/api'
import { StatusBadge } from './ItemCard'

export default function ItemDetailModal({ item, session, onClose, onResolved, onUpdated, onDeleted, onSwitchItem }) {
  const [resolving, setResolving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [editing, setEditing] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [error, setError] = useState(null)
  const [matchState, setMatchState] = useState({ itemId: null, matches: [] })
  const matches = matchState.itemId === item.id ? matchState.matches : []
  const matchesLoading = item.status === 'OPEN' && matchState.itemId !== item.id

  const isOwner = session && Number(session.id) === Number(item.user_id)
  const isAdmin = session && String(session.role).toUpperCase() === 'ADMIN'
  const canResolve = (isOwner || isAdmin) && item.status === 'OPEN'
  const canManage = isOwner || isAdmin

  async function handleDelete() {
    if (!canManage || deleting || !window.confirm('Delete this report? It will be removed from the feed and Insights.')) return
    setDeleting(true)
    setError(null)
    try {
      await deleteItem(item.id)
      onDeleted(item.id)
    } catch (e) {
      setError(e.message || 'Could not delete this report')
      setDeleting(false)
    }
  }

  async function handleResolve() {
    if (!canResolve || resolving) return
    setResolving(true)
    setError(null)
    try {
      const updated = await resolveItem(item.id)
      onResolved(updated)
    } catch (e) {
      setError(e.message || 'Could not mark this item resolved')
      setResolving(false)
    }
  }

  useEffect(() => {
    if (item.status !== 'OPEN') return
    let cancelled = false
    getPossibleMatches(item.id)
      .then((result) => {
        if (!cancelled) setMatchState({ itemId: item.id, matches: result })
      })
      .catch(() => {
        if (!cancelled) setMatchState({ itemId: item.id, matches: [] })
      })
    return () => {
      cancelled = true
    }
  }, [item.id, item.status])

  return (
    <>
    <Modal title="Item Details" onClose={onClose}>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 [scrollbar-width:thin]">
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
        </div>
        <div className="mt-3 overflow-hidden rounded-md border border-line bg-paper">
          {item.image_url ? (
            <button type="button" onClick={() => setLightboxOpen(true)} className="w-full cursor-zoom-in outline-none">
              <img src={item.image_url} alt={`Photo of ${item.title}`} className="max-h-72 w-full object-contain" />
            </button>
          ) : (
            <div className="flex items-center gap-2 px-3 py-3 text-[12px] text-ink-soft">
              <ImageOff size={15} aria-hidden="true" />No photo attached
            </div>
          )}
        </div>
        <h3 className="mt-2 text-lg font-semibold leading-snug text-ink">{item.title}</h3>

        <dl className="mt-3 space-y-2 text-[13px]">
          <div className="flex gap-2">
            <dt className="w-20 shrink-0 text-ink-soft">Category</dt>
            <dd className="text-ink">{item.category}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-20 shrink-0 text-ink-soft">Location</dt>
            <dd className="flex items-start gap-1 text-ink">
              <MapPin size={13} aria-hidden="true" className="mt-0.5 shrink-0" />
              {item.location_name || 'Not specified'}
              {item.latitude != null && item.longitude != null && (
                <span className="ml-1 text-ink-soft">
                  ({item.latitude.toFixed(4)}, {item.longitude.toFixed(4)})
                </span>
              )}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-20 shrink-0 text-ink-soft">Reported</dt>
            <dd className="text-ink">
              {new Date(item.created_at).toLocaleString(undefined, {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-20 shrink-0 text-ink-soft">Posted by</dt>
            <dd className="text-ink">{item.full_name}</dd>
          </div>
        </dl>

        <p className="mt-3 border-t border-line pt-3 text-[13px] leading-relaxed text-ink">
          {item.description}
        </p>

        <div className="mt-4 rounded-md border border-line bg-paper px-3 py-2.5">
          <p className="text-[12px] font-medium text-ink">Contact information</p>
          {item.contact_info !== null && item.contact_info !== undefined ? (
            <>
              <p className="mt-0.5 break-words text-[13px] text-ink">{item.contact_info || 'Not provided'}</p>
              <p className="mt-1 flex items-start gap-1 text-[11px] text-ink-soft">
                <ShieldAlert size={12} aria-hidden="true" className="mt-0.5 shrink-0" />
                Pilot notice: contact access is not production-secure. Avoid sharing sensitive information.
              </p>
            </>
          ) : (
            <p className="mt-0.5 text-[12px] text-ink-soft">
              The report owner chose to keep their contact information private. If you found this item, file a FOUND report so the owner can follow up if the reports match.
            </p>
          )}
        </div>

        {error && (
          <p className="mt-3 rounded-md border border-lost bg-lost-bg px-3 py-2 text-[12px] text-lost" role="alert">
            {error}
          </p>
        )}

        {canManage && (
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => setEditing(true)} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-sm text-ink hover:bg-paper"><Pencil size={15} aria-hidden="true" />Edit report</button>
            <button type="button" onClick={handleDelete} disabled={deleting} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-lost/40 px-3 text-sm text-lost hover:bg-lost-bg disabled:opacity-60"><Trash2 size={15} aria-hidden="true" />{deleting ? 'Deleting…' : 'Delete'}</button>
          </div>
        )}

        {canResolve && (
          <button
            type="button"
            onClick={handleResolve}
            disabled={resolving}
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md bg-accent px-3 text-sm font-medium text-black hover:bg-[#d6c9b2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CheckCircle2 size={15} aria-hidden="true" />
            {resolving ? 'Marking resolved…' : 'Mark Resolved'}
          </button>
        )}

        {item.status === 'OPEN' && (
          <div className="mt-4 rounded-md border border-line">
            <div className="flex items-center justify-between border-b border-line px-3 py-2">
              <p className="text-[12px] font-medium text-ink">Suggested matches</p>
              <span className="text-[11px] text-ink-soft">v2 similarity</span>
            </div>
            <div className="px-3 py-2.5">
              {matchesLoading ? (
                <p className="text-[12px] text-ink-soft">Finding possible matches…</p>
              ) : matches.length === 0 ? (
                <p className="text-[12px] text-ink-soft">No suggested matches are available for this report.</p>
              ) : (
                matches.map((m) => (
                  <div key={m.id} className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge type={m.type} status={m.status} />
                      <span className="min-w-0 flex-1 text-[13px] font-medium text-ink">{m.title}</span>
                      <span className="shrink-0 font-mono text-[11px] text-accent">{Number(m.match_score || 0).toFixed(0)}%</span>
                    </div>
                    <p className="text-[12px] text-ink-soft">
                      {m.location_name || 'No location given'}
                      {m.match_reason ? ` · ${m.match_reason}` : ' · Similar report details'}
                    </p>
                    {onSwitchItem && (
                      <button
                        type="button"
                        onClick={() => onSwitchItem(m.id)}
                        className="inline-flex min-h-11 items-center self-start text-[12px] font-medium text-ink underline hover:text-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink"
                      >
                        View matched report
                      </button>
                    )}
                  </div>
                ))
              )}
              <p className="mt-2 text-[11px] text-ink-soft">
                Suggestions are based on report details and may need manual confirmation.
              </p>
            </div>
          </div>
        )}
      </div>
    </Modal>
    {editing && <EditReportModal item={item} onClose={() => setEditing(false)} onSaved={(updated) => { onUpdated(updated); setEditing(false) }} />}
    {lightboxOpen && (
      <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm" onClick={() => setLightboxOpen(false)}>
        <button type="button" onClick={() => setLightboxOpen(false)} className="absolute right-4 top-4 text-white/70 hover:text-white"><X size={32} /></button>
        <img src={item.image_url} alt={item.title} className="max-h-full max-w-full rounded-sm object-contain shadow-2xl" />
      </div>
    )}
    </>
  )
}
