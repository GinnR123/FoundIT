import { useState, useEffect } from 'react'

const DRAFT_KEY = 'foundit.report_draft'

export function useReportDraft() {
  const [draft, setDraft] = useState(null)
  const [restored, setRestored] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem(DRAFT_KEY)
    if (saved) {
      try {
        setDraft(JSON.parse(saved))
      } catch {
        localStorage.removeItem(DRAFT_KEY)
      }
    }
  }, [])

  function saveDraft(form) {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(form))
    setDraft(form)
  }

  function clearDraft() {
    localStorage.removeItem(DRAFT_KEY)
    setDraft(null)
    setRestored(false)
  }

  return { draft, restored, setRestored, saveDraft, clearDraft }
}
