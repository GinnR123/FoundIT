import { useState, useRef } from 'react'
import Modal from './Modal'
import { CATEGORIES } from '../data/categories'
import { updateItem } from '../services/api'
import { ImagePlus, Trash2 } from 'lucide-react'

export default function EditReportModal({ item, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: item.title || '',
    description: item.description || '',
    category: item.category || 'Other',
    location_name: item.location_name || '',
    area_type: item.area_type || 'OTHER',
    contact_info: item.contact_info || '',
    contact_public: Boolean(item.contact_public),
  })
  const [photo, setPhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(item.image_url || null)
  const [removeImage, setRemoveImage] = useState(false)
  const fileInputRef = useRef(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const inputClass = 'mt-1 min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
  const labelClass = 'block text-xs font-medium text-ink'
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try {
      const formData = new FormData()
      Object.entries(form).forEach(([key, value]) => formData.append(key, value))
      if (photo) formData.append('image', photo)
      if (removeImage) formData.append('remove_image', 'true')

      const updated = await updateItem(item.id, formData)
      onSaved(updated)
    } catch (e) {
      setError(e.message || 'Could not update this report.')
      setSaving(false)
    }
  }

  function handlePhotoChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setPhoto(file)
    setPhotoPreview(URL.createObjectURL(file))
    setRemoveImage(false)
  }

  function handleRevert() {
    setPhoto(null)
    setPhotoPreview(item.image_url || null)
    setRemoveImage(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function handleRemove() {
    setPhoto(null)
    setPhotoPreview(null)
    setRemoveImage(true)
  }

  return <Modal title="Edit report" onClose={onClose}>
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-3">
        <div>
          <label className={labelClass}>Item photo</label>
          <div className="mt-2 flex items-start gap-4">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-line bg-paper">
              {photoPreview ? (
                <img src={photoPreview} alt="Preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-ink-soft">
                  <ImagePlus size={24} />
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <input type="file" ref={fileInputRef} onChange={handlePhotoChange} accept="image/*" className="sr-only" id="edit-photo-input" />
              <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex min-h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 text-xs text-ink hover:bg-paper">
                <ImagePlus size={14} /> {item.image_url ? 'Replace photo' : 'Upload photo'}
              </button>
              {(photo || removeImage || (item.image_url && !photoPreview)) && (
                <button type="button" onClick={handleRevert} className="text-left text-xs text-ink-soft underline hover:text-ink">
                  Revert change
                </button>
              )}
              {photoPreview && (
                <button type="button" onClick={handleRemove} className="inline-flex min-h-9 items-center gap-2 rounded-md border border-lost/40 bg-surface px-3 text-xs text-lost hover:bg-lost-bg">
                  <Trash2 size={14} /> Remove photo
                </button>
              )}
            </div>
          </div>
        </div>
        <div><label className={labelClass} htmlFor="edit-title">Title</label><input id="edit-title" className={inputClass} value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={200} required /></div>
        <div><label className={labelClass} htmlFor="edit-description">Description</label><textarea id="edit-description" className={`${inputClass} py-2`} rows={4} value={form.description} onChange={(e) => set('description', e.target.value)} required /></div>
        <div><label className={labelClass} htmlFor="edit-category">Category</label><select id="edit-category" className={inputClass} value={form.category} onChange={(e) => set('category', e.target.value)}>{CATEGORIES.map((category) => <option key={category.value} value={category.value}>{category.label}</option>)}</select></div>
        <div><label className={labelClass} htmlFor="edit-location">Location or landmark</label><input id="edit-location" className={inputClass} value={form.location_name} onChange={(e) => set('location_name', e.target.value)} maxLength={150} required /></div>
        <div><label className={labelClass} htmlFor="edit-area">General area type</label><select id="edit-area" className={inputClass} value={form.area_type} onChange={(e) => set('area_type', e.target.value)}><option value="ACADEMIC">Public building or service</option><option value="DINING">Food and dining</option><option value="RECREATION">Recreation and sports</option><option value="OUTDOOR">Outdoor area</option><option value="OTHER">Other area</option></select></div>
        <div><label className={labelClass} htmlFor="edit-contact">Contact information</label><input id="edit-contact" className={inputClass} value={form.contact_info} onChange={(e) => set('contact_info', e.target.value)} maxLength={150} required /><label className="mt-2 flex min-h-11 items-start gap-2 text-xs leading-relaxed text-ink-soft"><input type="checkbox" checked={form.contact_public} onChange={(e) => set('contact_public', e.target.checked)} className="mt-1 h-4 w-4 accent-[#c9b99a]" /><span><strong className="font-medium text-ink">Show this contact information publicly.</strong> Anyone viewing this report can see it.</span></label></div>
        {error && <p role="alert" className="rounded-lg bg-lost-bg px-3 py-2 text-sm text-lost">{error}</p>}
      </div>
      <div className="flex justify-end gap-2 border-t border-line px-6 py-3"><button type="button" onClick={onClose} className="min-h-10 rounded-lg border border-line px-4 text-sm text-ink">Cancel</button><button type="submit" disabled={saving} className="min-h-10 rounded-lg bg-accent px-4 text-sm font-medium text-black disabled:opacity-60">{saving ? 'Saving…' : 'Save changes'}</button></div>
    </form>
  </Modal>
}
