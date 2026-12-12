import { useCallback, useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { Crosshair, LocateFixed, MapPin, ImagePlus, Crop, Trash2, Maximize2, Minimize2 } from 'lucide-react'
import Modal from './Modal'
import { createItem, geocodeLocation, scanImage, uploadImage } from '../services/api'
import useLeafletMap from '../hooks/useLeafletMap'
import { useReportDraft } from '../hooks/useReportDraft'
import { CATEGORIES } from '../data/categories'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const PRIVACY_DISCLAIMER = 'Automated scanning can miss sensitive information. Review your photo before submitting and avoid posting IDs, addresses, or private documents.'

const EMPTY_FORM = {
  type: 'LOST',
  title: '',
  description: '',
  category: CATEGORIES[0].value,
  location_name: '',
  area_type: '',
  contact_info: '',
  contact_public: false,
  latitude: undefined,
  longitude: undefined,
}

export default function ReportModal({ onClose, onCreated }) {
  const { draft, restored, setRestored, saveDraft, clearDraft } = useReportDraft()
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [geoState, setGeoState] = useState(null) // null | 'locating' | error message
  const [geoLookup, setGeoLookup] = useState(null) // null | 'looking' | result/fallback message
  const [photo, setPhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [scan, setScan] = useState(null)
  const [scanBusy, setScanBusy] = useState(false)
  const [scanError, setScanError] = useState(false)
  const [sensitiveConfirmed, setSensitiveConfirmed] = useState(false)
  const [mapExpanded, setMapExpanded] = useState(false)
  const [searchResults, setSearchResults] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const fileInputRef = useRef(null)
  const { containerRef, mapRef, invalidateSize } = useLeafletMap({ center: [7.07, 125.61], zoom: 14, invalidateOnMount: true })
  const pickerMarkerRef = useRef(null)

  useEffect(() => {
    if (!mapExpanded) return undefined
    const previousOverflow = document.body.style.overflow
    const onKeyDown = (event) => { if (event.key === 'Escape') setMapExpanded(false) }
    window.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    invalidateSize()
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      invalidateSize()
    }
  }, [mapExpanded, invalidateSize])

  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview) }, [photoPreview])

  async function selectPhoto(file) {
    if (!file) return
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrors((e) => ({ ...e, photo: 'Choose a JPEG, PNG, or WebP image.' }))
      return
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setErrors((e) => ({ ...e, photo: 'Image must be 5 MB or smaller.' }))
      return
    }
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhoto(file)
    setPhotoPreview(URL.createObjectURL(file))
    setScan(null)
    setScanError(false)
    setSensitiveConfirmed(false)
    setErrors((e) => ({ ...e, photo: undefined }))
    setScanBusy(true)
    try { setScan(await scanImage(file)) }
    catch { setScanError(true) }
    finally { setScanBusy(false) }
  }

  async function cropPhoto() {
    if (!photoPreview || !photo) return
    try {
      const image = new Image()
      image.src = photoPreview
      await image.decode()
      const side = Math.floor(Math.min(image.naturalWidth, image.naturalHeight) * 0.8)
      const sx = Math.floor((image.naturalWidth - side) / 2)
      const sy = Math.floor((image.naturalHeight - side) / 2)
      const canvas = document.createElement('canvas')
      canvas.width = side
      canvas.height = side
      canvas.getContext('2d').drawImage(image, sx, sy, side, side, 0, 0, side, side)
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, photo.type, 0.92))
      if (!blob) throw new Error('Could not crop image')
      const cropped = new File([blob], photo.name, { type: photo.type })
      await selectPhoto(cropped)
    } catch {
      setErrors((e) => ({ ...e, photo: 'Could not crop this image. Try replacing or removing it.' }))
    }
  }

  function removePhoto() {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhoto(null)
    setPhotoPreview(null)
    setScan(null)
    setScanError(false)
    setSensitiveConfirmed(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  useEffect(() => {
    if (draft && !restored) {
      setForm((prev) => ({
        ...EMPTY_FORM,
        ...draft,
        // Ensure strings are not null/undefined
        title: draft.title || '',
        description: draft.description || '',
        location_name: draft.location_name || '',
        contact_info: draft.contact_info || '',
      }))
      setRestored(true)
    }
  }, [draft, restored, setRestored])

  function set(field, value) {
    const nextForm = { ...form, [field]: value }
    setForm(nextForm)
    saveDraft(nextForm)
    setErrors((e) => ({ ...e, [field]: undefined }))
  }

  const wrapCoords = (lat, lng) => {
    const latitude = parseFloat(lat)
    const longitude = parseFloat(lng)
    if (isNaN(latitude) || isNaN(longitude)) return { latitude: 0, longitude: 0 }
    const wrapped = L.latLng([latitude, longitude]).wrap()
    return {
      latitude: Number(wrapped.lat.toFixed(6)),
      longitude: Number(wrapped.lng.toFixed(6)),
    }
  }

  // Let the user click the map to drop or move a pin.
  const setPin = useCallback((lat, lng) => {
    const map = mapRef.current
    if (!map) return
    const { latitude, longitude } = wrapCoords(lat, lng)
    if (pickerMarkerRef.current) {
      pickerMarkerRef.current.setLatLng([latitude, longitude])
    } else {
      pickerMarkerRef.current = L.circleMarker([latitude, longitude], {
        radius: 8,
        color: '#1a1918',
        weight: 2,
        fillColor: '#1a1918',
        fillOpacity: 0.8,
      }).addTo(map)
    }
    setForm((f) => ({ ...f, latitude, longitude }))
  }, [mapRef])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const handleMapClick = (e) => setPin(e.latlng.lat, e.latlng.lng)
    map.on('click', handleMapClick)
    return () => map.off('click', handleMapClick)
  }, [mapRef, setPin])

  function clearPin() {
    if (pickerMarkerRef.current) {
      pickerMarkerRef.current.remove()
      pickerMarkerRef.current = null
    }
    setForm((f) => ({ ...f, latitude: undefined, longitude: undefined }))
  }

  async function handleSearchMap(e) {
    e?.preventDefault()
    if (!searchQuery.trim() || searching) return
    setSearching(true)
    setSearchResults([])
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(searchQuery)}`)
      const data = await res.json()
      setSearchResults(data)
      if (data.length === 0) setGeoLookup('No matching place found. Try a nearby street or city, or click the map directly.')
      else setGeoLookup(null)
    } catch {
      setGeoLookup('Could not search map. Try manual pinning.')
    } finally {
      setSearching(false)
    }
  }

  function selectSearchResult(result) {
    const lat = parseFloat(result.lat)
    const lon = parseFloat(result.lon)
    setPin(lat, lon)
    const map = mapRef.current
    if (map) map.flyTo([lat, lon], 16)
    setSearchResults([])
    setSearchQuery('')
    if (!form.location_name.trim()) {
      set('location_name', result.display_name.split(',')[0])
    }
  }

  function handleUseCurrentLocation() {
    if (!('geolocation' in navigator)) {
      setGeoState('Location services are not available in this browser.')
      return
    }
    setGeoState('locating')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        setPin(latitude, longitude)
        const map = mapRef.current
        if (map) map.setView([latitude, longitude], 15)
        setGeoState(null)
      },
      (err) => {
        setGeoState(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was denied. You can click the map instead.'
            : err.code === err.TIMEOUT
              ? 'Getting your location timed out. Try again or click the map.'
              : 'Your location could not be determined. Try again or click the map.'
        )
      },
      { timeout: 10000 }
    )
  }

  function validate() {
    const next = {}
    if (!form.title.trim()) next.title = 'Title is required.'
    if (!form.description.trim()) next.description = 'Description is required.'
    if (!form.location_name.trim()) next.location_name = 'Location or landmark is required.'
    if (!form.area_type) next.area_type = 'Select the general area type.'
    if (!form.contact_info.trim()) next.contact_info = 'Contact information is required.'
    if (form.latitude != null && form.longitude != null) {
      const { latitude, longitude } = form
      if (
        typeof latitude !== 'number' || typeof longitude !== 'number' ||
        !isFinite(latitude) || !isFinite(longitude) ||
        latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180
      ) {
        next.coords = 'The map pin has invalid coordinates. Please pick the point again.'
      }
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (submitting) return
    if (!validate()) return
    setSubmitting(true)
    try {
      const uploadedImage = photo ? await uploadImage(photo) : {}
      const item = await createItem({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        location_name: form.location_name.trim(),
        area_type: form.area_type,
        contact_info: form.contact_info.trim(),
        latitude: form.latitude ?? null,
        longitude: form.longitude ?? null,
        ...uploadedImage,
      })
      setForm(EMPTY_FORM)
      clearDraft()
      clearPin()
      onCreated(item)
    } catch (err) {
      setErrors({ submit: err.message || 'Could not submit the report. Try again.' })
      setSubmitting(false)
    }
  }

  const inputCls =
    'min-h-11 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ink sm:h-9 sm:min-h-0'
  const labelCls = 'block text-[12px] font-medium text-ink'

  return (
    <Modal title="Report an Item" onClose={onClose} wide>
      <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 [scrollbar-width:thin]">
        {restored && <div className="mb-4 flex items-center justify-between rounded-md border border-found-bg bg-found-bg/30 px-3 py-2 text-sm text-found"><p>Draft restored</p><button type="button" onClick={clearDraft} className="text-[12px] underline hover:text-ink">Clear draft</button></div>}
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">Item details</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="r-type" className={labelCls}>Report type</label>
            <select id="r-type" value={form.type} onChange={(e) => set('type', e.target.value)} className={`mt-1 ${inputCls}`}>
              <option value="LOST">I lost something</option>
              <option value="FOUND">I found something</option>
            </select>
          </div>
          <div>
            <label htmlFor="r-category" className={labelCls}>Category</label>
            <select id="r-category" value={form.category} onChange={(e) => set('category', e.target.value)} className={`mt-1 ${inputCls}`}>
              {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
        </div>

        <div className="mt-3">
          <label htmlFor="r-title" className={labelCls}>Title</label>
          <input
            id="r-title" type="text" value={form.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="e.g. Black leather wallet near Central Library"
            aria-invalid={!!errors.title}
            className={`mt-1 ${inputCls} ${errors.title ? 'border-lost' : ''}`}
          />
          {errors.title && <p className="mt-1 text-[12px] text-lost" role="alert">{errors.title}</p>}
        </div>

        <div className="mt-3">
          <label htmlFor="r-desc" className={labelCls}>Description</label>
          <textarea
            id="r-desc" rows={3} value={form.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="What it looks like, when it was lost or found, any identifying details"
            aria-invalid={!!errors.description}
            className={`mt-1 w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent ${errors.description ? 'border-lost' : 'border-line'}`}
          />
          {errors.description && <p className="mt-1 text-[12px] text-lost" role="alert">{errors.description}</p>}
        </div>

        <p className="mb-2 mt-6 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">Location</p>
        <div className="mt-3">
          <label htmlFor="r-location" className={labelCls}>Location or landmark</label>
          <div className="mt-1 flex gap-2">
            <input
              id="r-location" type="text" value={form.location_name}
              onChange={(e) => set('location_name', e.target.value)}
              placeholder="e.g. Main Metro Station, North Gate"
              aria-invalid={!!errors.location_name}
              className={inputCls}
            />
            <button
              type="button"
              onClick={handleSearchMap}
              style={{ display: 'none' }}
              disabled={!form.location_name.trim() || geoLookup === 'looking'}
              title="Search the location on the map"
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-[12px] text-ink hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-60 sm:h-9 sm:min-h-0"
            >
              <LocateFixed size={13} aria-hidden="true" />
              {geoLookup === 'looking' ? 'Searching…' : 'Find on map'}
            </button>
          </div>
          <p className="mt-1 text-[11px] text-ink-soft">
            "Find on map" sends the typed location text to OpenStreetMap Nominatim.
          </p>
          {geoLookup && geoLookup !== 'looking' && (
            <p className="mt-1 text-[12px] text-lost" role="alert">{geoLookup}</p>
          )}
          {errors.location_name && <p className="mt-1 text-[12px] text-lost" role="alert">{errors.location_name}</p>}
        </div>

        <div className="mt-3">
          <label htmlFor="r-area-type" className={labelCls}>General area type</label>
          <select
            id="r-area-type"
            value={form.area_type}
            onChange={(e) => set('area_type', e.target.value)}
            aria-invalid={!!errors.area_type}
            className={`mt-1 ${inputCls} ${errors.area_type ? 'border-lost' : ''}`}
          >
            <option value="">Choose a broad area</option>
            <option value="ACADEMIC">Academic area</option>
            <option value="DINING">Food and dining</option>
            <option value="RECREATION">Recreation and sports</option>
            <option value="OUTDOOR">Outdoor area</option>
            <option value="OTHER">Other area</option>
          </select>
          <p className="mt-1 text-[11px] text-ink-soft">This broad category is used for anonymous community trends.</p>
          {errors.area_type && <p className="mt-1 text-[12px] text-lost" role="alert">{errors.area_type}</p>}
        </div>

        <p className="mb-2 mt-6 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">Contact and photo</p>
        <div className="mt-3">
          <label htmlFor="r-contact" className={labelCls}>Contact information</label>
          <input
            id="r-contact" type="text" value={form.contact_info}
            onChange={(e) => set('contact_info', e.target.value)}
            placeholder="e.g. you@example.com / 555-010-0000"
            aria-invalid={!!errors.contact_info}
            className={`mt-1 ${inputCls} ${errors.contact_info ? 'border-lost' : ''}`}
          />
          {errors.contact_info && <p className="mt-1 text-[12px] text-lost" role="alert">{errors.contact_info}</p>}
          <label className="mt-2 flex min-h-11 items-start gap-2 text-[12px] leading-relaxed text-ink-soft">
            <input type="checkbox" checked={form.contact_public} onChange={(e) => set('contact_public', e.target.checked)} className="mt-1 h-4 w-4 accent-[#c9b99a]" />
            <span><strong className="font-medium text-ink">Show this contact information publicly.</strong> Anyone viewing this report can see it. Leave unchecked to keep it private.</span>
          </label>
        </div>

        <div className="mt-4 rounded-md border border-line bg-paper p-3">
          <label className={labelCls} htmlFor="r-photo">Photo (optional)</label>
          <input ref={fileInputRef} id="r-photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => selectPhoto(e.target.files?.[0])} />
          {photoPreview ? <div className="mt-2 flex flex-wrap items-start gap-3">
            <img src={photoPreview} alt="Selected report preview" className="h-24 w-24 rounded-md border border-line object-cover" />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { if (fileInputRef.current) fileInputRef.current.value = ''; fileInputRef.current?.click() }} className="inline-flex min-h-11 items-center gap-1 rounded-md border border-line px-3 text-xs text-ink"><ImagePlus size={14} />Replace</button>
              {scan?.flagged && <button type="button" onClick={cropPhoto} disabled={scanBusy} className="inline-flex min-h-11 items-center gap-1 rounded-md border border-line px-3 text-xs text-ink disabled:opacity-60"><Crop size={14} />Crop center</button>}
              <button type="button" onClick={removePhoto} className="inline-flex min-h-11 items-center gap-1 rounded-md border border-line px-3 text-xs text-ink"><Trash2 size={14} />Remove</button>
            </div>
          </div> : <button type="button" onClick={() => fileInputRef.current?.click()} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-md border border-line px-3 text-sm text-ink hover:bg-elevated"><ImagePlus size={15} />Choose photo</button>}
          {scanBusy && <p className="mt-2 text-[12px] text-ink-soft" role="status">Checking photo for sensitive details…</p>}
          {scan?.flagged && <div className="mt-3 rounded-md border border-lost bg-lost-bg p-3 text-[12px] text-lost" role="alert"><p className="font-semibold">This photo may show sensitive information.</p><ul className="mt-1 list-inside list-disc">{scan.reasons?.map((reason, index) => <li key={`${reason}-${index}`}>{reason}</li>)}</ul><label className="mt-2 flex min-h-11 items-start gap-2 text-ink"><input type="checkbox" checked={sensitiveConfirmed} onChange={(e) => setSensitiveConfirmed(e.target.checked)} className="mt-1 h-4 w-4 accent-[#c9b99a]" /><span>I reviewed this image and confirm I want to share it.</span></label></div>}
          {(scan?.disclaimer || PRIVACY_DISCLAIMER) && <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">{scan?.disclaimer || PRIVACY_DISCLAIMER}</p>}
          {(scan?.scan_unavailable || scanError) && <p className="mt-1 text-[11px] text-ink-soft">Photo check is unavailable right now. You can still continue after reviewing the image.</p>}
          {errors.photo && <p className="mt-1 text-[12px] text-lost" role="alert">{errors.photo}</p>}
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between gap-3">
            <span className={labelCls}>Pin the spot <span className="font-normal text-ink-soft">(optional)</span></span>
            {!mapExpanded && <button type="button" onClick={() => setMapExpanded(true)} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-xs text-ink hover:bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"><Maximize2 size={13} aria-hidden="true" />Full-screen map</button>}
          </div>
          <p className="mt-1 text-[11px] text-ink-soft">Click the map to place a pin or search a place below.</p>

          {/* Search place on map */}
          <div className="relative mt-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSearchMap(); } }}
                placeholder="Search a place, street, or city..."
                className={inputCls}
              />
              <button
                type="button"
                onClick={handleSearchMap}
                disabled={searching}
                className="inline-flex min-h-11 shrink-0 items-center rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink hover:bg-paper disabled:opacity-50 sm:h-9 sm:min-h-0"
              >
                {searching ? 'Searching...' : 'Search'}
              </button>
            </div>
            {searchResults.length > 0 && (
              <ul className="absolute left-0 right-0 top-full z-[1200] mt-1 max-h-48 overflow-y-auto rounded-md border border-line bg-surface shadow-lg">
                {searchResults.map((res) => (
                  <li key={res.place_id}>
                    <button
                      type="button"
                      onClick={() => selectSearchResult(res)}
                      className="w-full px-3 py-2 text-left text-xs text-ink hover:bg-elevated"
                    >
                      {res.display_name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {geoLookup && (
            <p className="mt-1 text-[12px] text-lost" role="alert">{geoLookup}</p>
          )}

          <div className={mapExpanded ? 'fixed inset-3 z-[1100] flex flex-col rounded-2xl border border-line-strong bg-paper p-3 shadow-2xl sm:inset-6 sm:p-5' : 'mt-2 h-44 overflow-hidden rounded-xl border border-line sm:h-52'} role={mapExpanded ? 'dialog' : undefined} aria-modal={mapExpanded ? 'true' : undefined} aria-label={mapExpanded ? 'Full-screen report location map' : undefined}>
            {mapExpanded && <div className="mb-3 flex shrink-0 items-center justify-between gap-4 border-b border-line pb-3">
              <div><p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft">Location picker</p><p className="mt-1 text-sm text-ink">Click to place or move the report pin</p></div>
              <button type="button" onClick={() => setMapExpanded(false)} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line bg-surface px-3 text-sm text-ink hover:bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"><Minimize2 size={15} aria-hidden="true" />Close map</button>
            </div>}
            <div className={mapExpanded ? 'min-h-0 flex-1 overflow-hidden rounded-xl border border-line' : 'h-full'}>
              <div ref={containerRef} className="h-full w-full" />
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={geoState === 'locating'}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-[12px] text-ink hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-60 sm:h-8 sm:min-h-0"
            >
              <Crosshair size={13} aria-hidden="true" />
              {geoState === 'locating' ? 'Locating…' : 'Use Current Location'}
            </button>
            {form.latitude != null && form.longitude != null ? (
              <span className="inline-flex items-center gap-1 text-[12px] text-ink">
                <MapPin size={12} aria-hidden="true" />
                Pin set ({form.latitude.toFixed(4)}, {form.longitude.toFixed(4)})
                <button type="button" onClick={clearPin} className="ml-1 underline hover:text-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink">
                  Remove
                </button>
              </span>
            ) : (
              <span className="text-[12px] text-ink-soft">No map pin attached — click the map to add one.</span>
            )}
          </div>
          {geoState && geoState !== 'locating' && (
            <p className="mt-1 text-[12px] text-lost" role="alert">{geoState}</p>
          )}
          {errors.coords && <p className="mt-1 text-[12px] text-lost" role="alert">{errors.coords}</p>}
        </div>

        {errors.submit && (
          <p className="mt-3 rounded-md border border-lost bg-lost-bg px-3 py-2 text-[12px] text-lost" role="alert">
            {errors.submit}
          </p>
        )}
        </div>

        <div className="mt-auto flex shrink-0 justify-end gap-2 border-t border-line bg-surface px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center rounded-md border border-line bg-surface px-3 text-sm text-ink hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:h-9 sm:min-h-0"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || scanBusy || (scan?.flagged && !sensitiveConfirmed)}
            className="inline-flex min-h-11 items-center rounded-md bg-accent px-3 text-sm font-medium text-black hover:bg-[#d6c9b2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60 sm:h-9 sm:min-h-0"
          >
            {submitting ? 'Submitting…' : 'Submit Report'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
