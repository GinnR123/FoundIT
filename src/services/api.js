// Live API client for the Express + MySQL backend.
// Falls back to localStorage mocks when the backend is unavailable.
import { MOCK_ITEMS, MOCK_USERS } from '../data/mockItems.js'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '')
export const POLICY_VERSION = 'v1.0'
const SESSION_KEY = 'foundit.session'

function getSession() {
  try {
    // Remove any legacy persistent session so closing this tab signs out.
    try { localStorage.removeItem(SESSION_KEY) } catch { /* Legacy key may not be accessible. */ }
    const raw = sessionStorage.getItem(SESSION_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    return parsed && typeof parsed.id === 'number' ? parsed : null
  } catch {
    return null
  }
}

function writeSession(session) {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)) } catch { /* The current page can still use the in-memory session. */ }
}

async function fetchJSON(url, options = {}) {
  const session = getSession()
  const headers = { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...(options.headers || {}) }
  if (session?.token) headers.Authorization = `Bearer ${session.token}`
  const res = await fetch(url, { ...options, headers })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    const message = res.status === 401
      ? 'Please sign in again to continue.'
      : res.status === 403
        ? 'You do not have permission to do that.'
        : data.error || data.message || `Request failed (${res.status})`
    const error = new Error(message)
    error.status = res.status
    error.data = data
    throw error
  }
  if (res.status === 204) return null
  return res.json()
}

const isNetworkFailure = (error) => error instanceof TypeError
const canUseMockFallback = (error) => import.meta.env.DEV && isNetworkFailure(error)

// Mock fallback (used when backend is unreachable)
const ITEMS_KEY = 'foundit.items'
const USERS_KEY = 'foundit.users'
function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}
function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true } catch { return false }
}
function delay(ms = 250) { return new Promise(r => setTimeout(r, ms)) }
const isValidItem = (item) => item && typeof item.id === 'number' && typeof item.title === 'string' && (item.type === 'LOST' || item.type === 'FOUND') && (item.status === 'OPEN' || item.status === 'RESOLVED')
function seed() {
  if (!localStorage.getItem(ITEMS_KEY)) writeJSON(ITEMS_KEY, MOCK_ITEMS)
  if (!localStorage.getItem(USERS_KEY)) writeJSON(USERS_KEY, MOCK_USERS)
}
const dayMs = 86400000
function parseDatePhrase(text) {
  const t = String(text || '').toLowerCase()
  const now = new Date()
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  if (/\btoday\b/.test(t)) return [startOfDay(now), Date.now()]
  if (/\byesterday\b/.test(t)) return [startOfDay(now) - dayMs, startOfDay(now)]
  if (/\bthis week\b/.test(t)) { const monday = startOfDay(now) - ((now.getDay() + 6) % 7) * dayMs; return [monday, Date.now()] }
  const pastN = t.match(/\b(?:past|last)\s+(\d+)\s+days?\b/)
  if (pastN) return [Date.now() - Number(pastN[1]) * dayMs, Date.now()]
  return null
}

export async function getItems() {
  try { return await fetchJSON(`${API_BASE}/items`) } catch (error) {
    if (!canUseMockFallback(error)) throw error
    return MOCK_ITEMS
  }
}

export async function createItem(payload) {
  try {
    return await fetchJSON(`${API_BASE}/items`, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  } catch (error) {
    if (!canUseMockFallback(error)) throw error
    seed()
    await delay(400)
    const items = readJSON(ITEMS_KEY, [])
    const session = getSession()
    const id = items.reduce((max, item) => Math.max(max, item.id), 0) + 1
    const item = { id, user_id: session ? session.id : 0, full_name: session ? session.full_name : 'Anonymous', contact_info: payload.contact_info || '', contact_public: Boolean(payload.contact_public), type: payload.type, title: payload.title, description: payload.description, category: payload.category, location_name: payload.location_name, latitude: payload.latitude ?? null, longitude: payload.longitude ?? null, status: 'OPEN', matched_item_id: null, created_at: new Date().toISOString() }
    if (!isValidItem(item)) throw new Error('Invalid item data', { cause: error })
    if (!writeJSON(ITEMS_KEY, [...items, item])) throw new Error('Could not save item', { cause: error })
    return item
  }
}

async function postImage(path, file) {
  const body = new FormData()
  body.append('image', file)
  return fetchJSON(`${API_BASE}${path}`, { method: 'POST', body })
}

export function scanImage(file) {
  return postImage('/ai/scan-image', file)
}

export function uploadImage(file) {
  return postImage('/uploads/image', file)
}

export async function resolveItem(id) {
  try {
    return await fetchJSON(`${API_BASE}/items/${id}/resolve`, { method: 'PATCH' })
  } catch (error) {
    if (!canUseMockFallback(error)) throw error
    seed()
    await delay(200)
    const items = readJSON(ITEMS_KEY, [])
    const item = items.find((it) => it.id === id)
    if (!item) throw new Error('Item not found', { cause: error })
    if (item.status === 'RESOLVED') throw new Error('Item already resolved', { cause: error })
    const updated = items.map((it) => (it.id === id ? { ...it, status: 'RESOLVED' } : it))
    if (!writeJSON(ITEMS_KEY, updated)) throw new Error('Could not update item', { cause: error })
    return { ...item, status: 'RESOLVED' }
  }
}

export async function updateItem(id, payload) {
  return fetchJSON(`${API_BASE}/items/${id}`, {
    method: 'PATCH',
    body: payload instanceof FormData ? payload : JSON.stringify(payload),
  })
}

export async function refreshAnalytics() {
  return fetchJSON(`${API_BASE}/analytics/refresh`, { method: 'POST' })
}

export async function deleteItem(id) {
  return fetchJSON(`${API_BASE}/items/${id}`, { method: 'DELETE' })
}

export async function getPossibleMatches(itemId) {
  try {
    return await fetchJSON(`${API_BASE}/items/${itemId}/matches?algo=v2`)
  } catch (error) {
    if (!canUseMockFallback(error)) throw error
    seed()
    await delay(200)
    const items = readJSON(ITEMS_KEY, []).filter(isValidItem)
    const item = items.find((it) => it.id === itemId)
    if (!item || item.matched_item_id == null) return []
    const matched = items.filter((it) => it.id === item.matched_item_id)
    return matched.map((m) => ({ ...m, match_reason: buildMatchReason(item, m) }))
  }
}

function buildMatchReason(a, b) {
  const parts = []
  if (a.category === b.category) parts.push(`matching category (${a.category})`)
  if (a.location_name && b.location_name && a.location_name !== b.location_name) parts.push(`related location (${b.location_name})`)
  if (a.type !== b.type) parts.push(`opposite report type (${b.type})`)
  return parts.length ? parts.join(' and ') : 'similar report details'
}

export async function loginUser(email, password) {
  try {
    const result = await fetchJSON(`${API_BASE}/auth/login`, { method: 'POST', body: JSON.stringify({ email, password }) })
    return persistSession(result)
  } catch (error) {
    if (!canUseMockFallback(error)) throw error
    seed()
    await delay(400)
    const users = readJSON(USERS_KEY, [])
    const user = users.find((u) => u.email.toLowerCase() === String(email).toLowerCase())
    if (!user) throw new Error('No account found with that email', { cause: error })
    const session = { id: user.id, full_name: user.full_name, email: user.email, role: user.role }
    writeSession(session)
    return session
  }
}

export async function registerUser(full_name, email, password) {
  try {
    const result = await fetchJSON(`${API_BASE}/auth/register`, { method: 'POST', body: JSON.stringify({ full_name, email, password, policyVersion: POLICY_VERSION }) })
    return persistSession(result)
  } catch (error) {
    if (!canUseMockFallback(error)) throw error
    seed()
    await delay(400)
    const users = readJSON(USERS_KEY, [])
    if (users.some((u) => u.email.toLowerCase() === String(email).toLowerCase())) throw new Error('An account with that email already exists', { cause: error })
    const id = users.reduce((max, u) => Math.max(max, u.id), 0) + 1
    const user = { id, full_name, email, role: 'user' }
    if (!writeJSON(USERS_KEY, [...users, user])) throw new Error('Could not register', { cause: error })
    const session = { id, full_name, email, role: 'user' }
    writeSession(session)
    return session
  }
}

function persistSession(result) {
  const user = result?.user
  if (!user || !result.token) throw new Error('The server returned an invalid sign-in response.')
  const session = { ...user, token: result.token }
  writeSession(session)
  return session
}

export async function googleLogin(idToken, policyVersion) {
  const result = await fetchJSON(`${API_BASE}/auth/google`, {
    method: 'POST',
    body: JSON.stringify({ idToken, ...(policyVersion ? { policyVersion } : {}) }),
  })
  if (result.requiresPolicyAcceptance) return result
  return persistSession(result)
}

export { getSession }

export async function searchFinder(query, dateRange = {}) {
  try {
    return await fetchJSON(`${API_BASE}/ai/search`, { method: 'POST', body: JSON.stringify({ query, dateRange }) })
  } catch (error) {
    if (!canUseMockFallback(error)) throw error
    seed()
    await delay(300)
    const open = readJSON(ITEMS_KEY, []).filter((it) => it.status === 'OPEN')
    const range = parseDatePhrase(String(query || '')) || (dateRange.startDate || dateRange.endDate ? [dateRange.startDate ? new Date(dateRange.startDate).getTime() : 0, dateRange.endDate ? new Date(dateRange.endDate).getTime() + dayMs - 1 : Infinity] : null)
    let matches = open
    if (range) matches = matches.filter((it) => { const ts = new Date(it.created_at).getTime(); return ts >= range[0] && ts <= range[1] })
    const STOP = new Set(['show','all','the','a','an','items','item','unclaimed','from','to','this','past','last','days','day','week','today','yesterday','in','of','and','or','lost','found'])
    const words = String(query || '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w))
    if (words.length > 0) matches = matches.filter((it) => { const hay = `${it.title} ${it.description} ${it.category} ${it.location_name} ${it.type}`.toLowerCase(); return words.some((w) => hay.includes(w)) })
    const summary = range ? `Showing ${matches.length} unclaimed item${matches.length === 1 ? '' : 's'}${words.length ? ' matching your keywords' : ''} within the selected date range.` : `Showing ${matches.length} unclaimed item${matches.length === 1 ? '' : 's'} matching your query.`
    return { item_ids: matches.map((it) => it.id), summary }
  }
}

export function logoutUser() {
  try { sessionStorage.removeItem(SESSION_KEY) } catch { /* Continue clearing the legacy key. */ }
  try { localStorage.removeItem(SESSION_KEY) } catch { /* Clear the legacy key when storage allows it. */ }
}

// --- Geocoding (OpenStreetMap Nominatim) ---
const GEOCODE_MIN_INTERVAL = 1000
const geocodeCache = new Map()
let lastGeocodeAt = 0
let geocodeInFlight = null
async function geocodeLocation(query) {
  const key = String(query || '').trim().toLowerCase()
  if (!key) return null
  if (geocodeCache.has(key)) return geocodeCache.get(key)
  if (geocodeInFlight) return geocodeInFlight
  const wait = Math.max(0, lastGeocodeAt + GEOCODE_MIN_INTERVAL - Date.now())
  geocodeInFlight = (async () => {
    try { if (wait > 0) await delay(wait); lastGeocodeAt = Date.now(); const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(key)}`; const res = await fetch(url); if (!res.ok) throw new Error(`Geocoding failed (${res.status})`); const data = await res.json(); const hit = Array.isArray(data) && data.length > 0 ? data[0] : null; const result = hit ? { latitude: parseFloat(hit.lat), longitude: parseFloat(hit.lon) } : null; geocodeCache.set(key, result); return result } finally { geocodeInFlight = null }
  })()
  return geocodeInFlight
}
export { geocodeLocation }
