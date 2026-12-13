import { useEffect, useRef, useCallback } from 'react'
import { RotateCcw } from 'lucide-react'
import L from 'leaflet'
import useLeafletMap from '../hooks/useLeafletMap'

function createCustomIcon(type, status, isSelected = false) {
  const color = status === 'RESOLVED' ? '#6B7280' : type === 'LOST' ? '#F87171' : '#34D399'
  const strokeColor = isSelected ? '#FBBF24' : '#1F2937'
  const size = isSelected ? 32 : 24
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}">
      <path fill="${color}" stroke="${strokeColor}" stroke-width="${isSelected ? 2 : 1}" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
    </svg>
  `
  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
  })
}

function distanceKm(a, b) {
  const radians = (degrees) => (degrees * Math.PI) / 180
  const latDelta = radians(b.latitude - a.latitude)
  const lngDelta = radians(b.longitude - a.longitude)
  const latA = radians(a.latitude)
  const latB = radians(b.latitude)
  const haversine = Math.sin(latDelta / 2) ** 2
    + Math.cos(latA) * Math.cos(latB) * Math.sin(lngDelta / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
}

function buildPopup(item, onSelect) {
  const el = document.createElement('div')
  el.style.maxWidth = '200px'
  const badge = document.createElement('span')
  badge.textContent = item.status === 'RESOLVED' ? 'RESOLVED' : item.type
  badge.style.cssText = `font-size:10px;font-weight:600;padding:1px 6px;border-radius:4px;${
    item.status === 'RESOLVED'
      ? 'background:#292929;color:#a1a1a6'
      : item.type === 'LOST'
        ? 'background:#3a2d1b;color:#e8bd76'
        : 'background:#1d3325;color:#91d2a5'
  }`
  const title = document.createElement('div')
  title.textContent = item.title
  title.style.cssText = 'margin-top:4px;font-weight:600;font-size:13px;line-height:1.3'
  const loc = document.createElement('div')
  loc.textContent = item.location_name || ''
  loc.style.cssText = 'margin-top:2px;font-size:11px;color:#a1a1a6'
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.textContent = 'View details'
  btn.style.cssText = 'margin-top:6px;font-size:11px;text-decoration:underline;cursor:pointer;background:none;border:none;padding:0;color:#c9b99a'
  btn.addEventListener('click', () => onSelect(item.id))
  el.append(badge, title, loc, btn)
  return el
}

export default function ItemMap({ items, focusItemId, onFocusHandled, onSelectItem, expanded = false, visible = true }) {
  const { containerRef, mapRef, invalidateSize } = useLeafletMap({ center: [7.07, 125.61], zoom: 12 })

  const markersRef = useRef(new Map())
  const onSelectRef = useRef(onSelectItem)

  const fitBounds = useCallback(() => {
    const map = mapRef.current
    if (!map) return
    const withCoords = items.filter(
      (it) => it.latitude != null && it.longitude != null
    )
    if (withCoords.length > 0) {
      const newest = withCoords.reduce((latest, item) =>
        Date.parse(item.created_at) > Date.parse(latest.created_at) ? item : latest
      )
      const nearby = withCoords.filter((item) => distanceKm(newest, item) <= 75)
      const frameItems = nearby.length > 1 ? nearby : [newest]
      map.fitBounds(
        L.latLngBounds(frameItems.map((it) => [it.latitude, it.longitude])),
        { padding: [32, 32], maxZoom: 14 }
      )
    }
  }, [items, mapRef])

  useEffect(() => {
    onSelectRef.current = onSelectItem
  }, [onSelectItem])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const layer = L.layerGroup().addTo(map)
    const markers = markersRef.current
    const withCoords = items.filter(
      (it) => it.latitude != null && it.longitude != null
    )
    for (const item of withCoords) {
      const marker = L.marker([item.latitude, item.longitude], {
        icon: createCustomIcon(item.type, item.status),
      })
      marker.bindPopup(buildPopup(item, (id) => onSelectRef.current?.(id)))
      marker.addTo(layer)
      markers.set(item.id, marker)
    }

    fitBounds()

    return () => {
      layer.remove()
      markers.clear()
    }
  }, [items, mapRef, fitBounds])

  useEffect(() => {
    for (const item of items) {
      const marker = markersRef.current.get(item.id)
      if (marker) marker.setIcon(createCustomIcon(item.type, item.status, item.id === focusItemId))
    }
  }, [items, focusItemId])

  useEffect(() => {
    const map = mapRef.current
    if (!map || focusItemId == null) return
    const marker = markersRef.current.get(focusItemId)
    if (marker) {
      map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 14), { duration: 0.5 })
      marker.openPopup()
    }
    onFocusHandled?.()
  }, [focusItemId, mapRef, onFocusHandled])

  useEffect(() => {
    invalidateSize()
  }, [invalidateSize])

  useEffect(() => {
    if (!visible && !expanded) return undefined
    const frame = window.requestAnimationFrame(() => invalidateSize(false))
    return () => window.cancelAnimationFrame(frame)
  }, [visible, expanded, invalidateSize])

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" aria-label="Map of reported items" />
      <button
        type="button"
        onClick={fitBounds}
        className={`absolute right-3 z-[500] inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-surface/95 text-ink shadow-sm hover:border-line-strong hover:bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${expanded ? 'top-3' : 'top-16 sm:top-14'}`}
        title="Reset map view"
        aria-label="Reset map view"
      >
        <RotateCcw size={16} aria-hidden="true" />
      </button>
      <div className="absolute bottom-3 right-3 z-[500] flex flex-col gap-1 rounded-md border border-line bg-surface/90 p-2 text-[11px] shadow-sm backdrop-blur-sm">
        <div className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-[#F87171]" /><span className="text-ink">Lost</span></div>
        <div className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-[#34D399]" /><span className="text-ink">Found</span></div>
        <div className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-[#6B7280]" /><span className="text-ink">Resolved</span></div>
      </div>
    </div>
  )
}
