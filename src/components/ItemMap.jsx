import { useEffect, useRef } from 'react'
import L from 'leaflet'
import useLeafletMap from '../hooks/useLeafletMap'

const COLOR = { LOST: '#D97706', FOUND: '#059669' }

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

export default function ItemMap({ items, focusItemId, onFocusHandled, onSelectItem, expanded = false }) {
  const { containerRef, mapRef, invalidateSize } = useLeafletMap({})
  const markersRef = useRef(new Map())
  const onSelectRef = useRef(onSelectItem)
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
      const marker = L.circleMarker([item.latitude, item.longitude], {
        radius: 7,
        color: '#f5f5f7',
        weight: 1.5,
        fillColor: COLOR[item.type] || '#a1a1a6',
        fillOpacity: item.status === 'RESOLVED' ? 0.4 : 0.95,
      })
      marker.bindPopup(buildPopup(item, (id) => onSelectRef.current?.(id)))
      marker.addTo(layer)
      markers.set(item.id, marker)
    }
    // Keep the initial view around the newest report instead of zooming out to
    // every city in the database. Selecting a distant report still flies to it.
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
    return () => {
      layer.remove()
      markers.clear()
    }
  }, [items, mapRef])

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
    if (expanded) invalidateSize()
  }, [expanded, invalidateSize])

  return <div ref={containerRef} className="h-full w-full" aria-label="Map of reported items" />
}
