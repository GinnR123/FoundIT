import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

// Shared modal shell: Escape closes, backdrop click closes, clicks inside do not,
// body scroll is locked while open, focus returns to the opener on close.
export default function Modal({ title, onClose, children, wide = false, hideTitle = false }) {
  const panelRef = useRef(null)
  const restoreFocusRef = useRef(null)

  useEffect(() => {
    restoreFocusRef.current = document.activeElement
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    return () => {
      document.body.style.overflow = ''
      restoreFocusRef.current?.focus?.()
    }
  }, [])

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/55 p-3 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`flex max-h-[calc(100dvh-1.5rem)] w-full flex-col overflow-hidden sm:max-h-[90vh] ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-2xl border border-line-strong/60 bg-surface shadow-2xl outline-none`}
      >
        <div className={`flex shrink-0 items-center ${hideTitle ? 'justify-end' : 'justify-between'} px-6 pb-2 pt-5`}>
          {!hideTitle && <h2 className="text-[15px] font-semibold text-ink">{title}</h2>}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-soft hover:bg-paper hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-9 sm:w-9"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
