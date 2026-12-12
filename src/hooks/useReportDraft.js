import { useCallback, useState } from 'react'

const DRAFT_KEY = 'foundit.report_draft'

function readDraft() {
  try {
    const saved = localStorage.getItem(DRAFT_KEY)
    if (!saved) return null
    const parsed = JSON.parse(saved)
    const safeDraft = { ...parsed, contact_info: '', contact_public: false }
    localStorage.setItem(DRAFT_KEY, JSON.stringify(safeDraft))
    return safeDraft
  } catch {
    try { localStorage.removeItem(DRAFT_KEY) } catch { /* Storage may be disabled. */ }
    return null
  }
}

export function useReportDraft() {
  const [initialDraft] = useState(readDraft)
  const [draft, setDraft] = useState(initialDraft)
  const [restored, setRestored] = useState(Boolean(initialDraft))

  const saveDraft = useCallback((form) => {
    // Do not persist personal contact details in browser storage.
    const safeDraft = { ...form, contact_info: '', contact_public: false }
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(safeDraft)) } catch { /* Keep the in-memory form usable. */ }
    setDraft(safeDraft)
  }, [])

  const clearDraft = useCallback(() => {
    try { localStorage.removeItem(DRAFT_KEY) } catch { /* Nothing else to clear if storage is disabled. */ }
    setDraft(null)
    setRestored(false)
  }, [])

  return { draft, restored, setRestored, saveDraft, clearDraft }
}
