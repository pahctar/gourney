// Map and place-search provider for Create trip (Destination, Start at).
//
// Everything that talks to a map service lives in this one file, so the
// provider can be swapped (e.g. MapTiler or Stadia Maps before launch) without
// touching the pages. Today:
//   - search and reverse lookup: Geoapify (OpenStreetMap data) when
//     VITE_GEOAPIFY_KEY is set; otherwise the free public Photon server
//     (photon.komoot.io), which is often too slow to use
//   - map tiles: tile.openstreetmap.org (light use only; see docs/decisions.md)
// Only the text typed in a field, or a map position, is sent. Search is a
// convenience: if it fails or is slow, the user's own text is used as-is.

const PHOTON = 'https://photon.komoot.io'
const GEOAPIFY = 'https://api.geoapify.com/v1/geocode'

/** Read at call time so tests can switch providers. */
function geoapifyKey(): string | undefined {
  return import.meta.env.VITE_GEOAPIFY_KEY?.trim() || undefined
}

/** Credit shown under search results (required by both licences). */
export function searchCredit(): string {
  return geoapifyKey() ? 'Powered by Geoapify · © OpenStreetMap contributors' : 'Search © OpenStreetMap contributors'
}
const SEARCH_TIMEOUT_MS = 8000

export type LatLon = { lat: number; lon: number }

export type PlaceSuggestion = LatLon & {
  id: string
  /** Text saved in the field ("Samut Prakan, Thailand" / "Yaek Kor Por Aor"). */
  label: string
  /** Place name only, for the bold first line. */
  name: string
  /** Area, province, country: the grey second line. */
  detail: string
}

/** Destination: cities and areas. Start at: any place. */
export type PlaceKind = 'area' | 'any'

export const MAP_TILES = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
  maxZoom: 19,
}

/** Bangkok: where the map opens when we know nothing better. */
export const DEFAULT_CENTER: LatLon = { lat: 13.7563, lon: 100.5018 }

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] }
  properties: {
    osm_id?: number
    osm_type?: string
    name?: string
    street?: string
    housenumber?: string
    district?: string
    city?: string
    county?: string
    state?: string
    country?: string
  }
}

const AREA_LAYERS = ['city', 'district', 'locality', 'county', 'state', 'country']

function unique(parts: (string | undefined)[]): string[] {
  return parts.filter((x, i, arr): x is string => Boolean(x) && arr.indexOf(x) === i)
}

function toSuggestion(f: PhotonFeature, kind: PlaceKind, index: number): PlaceSuggestion | null {
  const p = f.properties
  const coords = f.geometry?.coordinates
  if (!coords) return null
  const street = p.street ? [p.housenumber, p.street].filter(Boolean).join(' ') : undefined
  const name = p.name ?? street
  if (!name) return null
  const label = kind === 'area' ? unique([name, p.country]).join(', ') : name
  const detail = unique([
    kind === 'area' ? undefined : p.name ? street : undefined,
    kind === 'area' ? undefined : p.district,
    p.city,
    p.county,
    p.state,
    p.country,
  ])
    .filter((x) => x !== name)
    .join(', ')
  return { id: `${p.osm_type ?? ''}${p.osm_id ?? index}`, label, name, detail, lat: coords[1], lon: coords[0] }
}

/** Search couldn't reach the service (offline, blocked, timed out). */
export class PlaceSearchError extends Error {
  constructor() {
    super('Place search is unavailable')
    this.name = 'PlaceSearchError'
  }
}

/** Features, or null if the service couldn't be reached. */
async function photon(path: string, params: URLSearchParams, signal?: AbortSignal): Promise<PhotonFeature[] | null> {
  const controller = new AbortController()
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort)
  const timer = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS)
  try {
    const res = await fetch(`${PHOTON}${path}?${params}`, { signal: controller.signal })
    if (!res.ok) return null
    const json = (await res.json()) as { features?: PhotonFeature[] }
    return json.features ?? []
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

type GeoapifyResult = {
  place_id?: string
  name?: string
  housenumber?: string
  street?: string
  suburb?: string
  district?: string
  city?: string
  county?: string
  state?: string
  country?: string
  address_line1?: string
  result_type?: string
  lat?: number
  lon?: number
}

/** Result types that count as a "city/area" for Destination. */
const AREA_TYPES = new Set(['city', 'county', 'state', 'country', 'suburb', 'district', 'locality', 'postcode'])

function fromGeoapify(r: GeoapifyResult, kind: PlaceKind, index: number): PlaceSuggestion | null {
  if (typeof r.lat !== 'number' || typeof r.lon !== 'number') return null
  const street = r.street ? [r.housenumber, r.street].filter(Boolean).join(' ') : undefined
  const name = r.name ?? r.address_line1 ?? street
  if (!name) return null
  const label = kind === 'area' ? unique([name, r.country]).join(', ') : name
  const detail = unique(
    kind === 'area'
      ? [r.county, r.state, r.country]
      : [r.name ? street : undefined, r.suburb ?? r.district, r.city, r.state, r.country],
  )
    .filter((x) => x !== name)
    .join(', ')
  return { id: r.place_id ?? `g${index}`, label, name, detail, lat: r.lat, lon: r.lon }
}

/** Results, or null if Geoapify couldn't be reached. */
async function geoapify(path: string, params: URLSearchParams, signal?: AbortSignal): Promise<GeoapifyResult[] | null> {
  const controller = new AbortController()
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort)
  const timer = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS)
  try {
    params.set('format', 'json')
    params.set('lang', 'en')
    params.set('apiKey', geoapifyKey() ?? '')
    const res = await fetch(`${GEOAPIFY}${path}?${params}`, { signal: controller.signal })
    if (!res.ok) return null
    const json = (await res.json()) as { results?: GeoapifyResult[] }
    return json.results ?? []
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

async function searchGeoapify(
  q: string,
  kind: PlaceKind,
  options: { signal?: AbortSignal; near?: LatLon | null; limit?: number },
): Promise<PlaceSuggestion[]> {
  const params = new URLSearchParams({ text: q, limit: String(options.limit ?? 8) })
  if (options.near) params.set('bias', `proximity:${options.near.lon.toFixed(5)},${options.near.lat.toFixed(5)}`)
  const results = await geoapify('/autocomplete', params, options.signal)
  if (results === null) {
    if (options.signal?.aborted) return []
    throw new PlaceSearchError()
  }
  // Destination: cities and areas first, other places after.
  const ordered =
    kind === 'area'
      ? [...results.filter((r) => AREA_TYPES.has(r.result_type ?? '')), ...results.filter((r) => !AREA_TYPES.has(r.result_type ?? ''))]
      : results
  return dedupe(ordered.map((r, i) => fromGeoapify(r, kind, i)))
}

function dedupe(list: (PlaceSuggestion | null)[]): PlaceSuggestion[] {
  const seen = new Set<string>()
  const out: PlaceSuggestion[] = []
  for (const s of list) {
    if (!s) continue
    const key = `${s.label}|${s.detail}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(s)
  }
  return out
}

/**
 * Up to `limit` places matching `query`; nearer ones first when `near` is
 * given. Throws PlaceSearchError if the service can't be reached (callers
 * aborting their own request get an empty list).
 */
export async function searchPlaces(
  query: string,
  kind: PlaceKind,
  options: { signal?: AbortSignal; near?: LatLon | null; limit?: number } = {},
): Promise<PlaceSuggestion[]> {
  const q = query.trim()
  if (q.length < 2) return []
  if (geoapifyKey()) return searchGeoapify(q, kind, options)
  const params = new URLSearchParams({ q, limit: String(options.limit ?? 8), lang: 'en' })
  if (options.near) {
    params.set('lat', options.near.lat.toFixed(5))
    params.set('lon', options.near.lon.toFixed(5))
  }
  let features: PhotonFeature[] | null = null
  if (kind === 'area') {
    const areaParams = new URLSearchParams(params)
    AREA_LAYERS.forEach((l) => areaParams.append('layer', l))
    features = await photon('/api/', areaParams, options.signal)
  }
  // Nothing matched as a city/area (or the area filter isn't supported):
  // search everything, so "Bang Kachao" or a spelling like "Samut Prakarn"
  // can still find something.
  if (!features?.length) {
    if (options.signal?.aborted) return []
    features = await photon('/api/', params, options.signal)
  }
  if (features === null) {
    if (options.signal?.aborted) return []
    throw new PlaceSearchError()
  }
  const seen = new Set<string>()
  const out: PlaceSuggestion[] = []
  features.forEach((f, i) => {
    const s = toSuggestion(f, kind, i)
    if (!s) return
    const key = `${s.label}|${s.detail}`
    if (seen.has(key)) return
    seen.add(key)
    out.push(s)
  })
  return out
}

/** The nearest named place to a map position, or null if none / offline. */
export async function reverseGeocode(at: LatLon, signal?: AbortSignal): Promise<PlaceSuggestion | null> {
  if (geoapifyKey()) {
    const results = await geoapify('/reverse', new URLSearchParams({ lat: at.lat.toFixed(6), lon: at.lon.toFixed(6), limit: '1' }), signal)
    const g = results?.[0] ? fromGeoapify(results[0], 'any', 0) : null
    return g ? { ...g, lat: at.lat, lon: at.lon } : null
  }
  const params = new URLSearchParams({ lat: at.lat.toFixed(6), lon: at.lon.toFixed(6), lang: 'en', limit: '1' })
  const [first] = (await photon('/reverse', params, signal)) ?? []
  const s = first ? toSuggestion(first, 'any', 0) : null
  // Keep the pin where the user put it, not where the place's centre is.
  return s ? { ...s, lat: at.lat, lon: at.lon } : null
}

/** Straight-line distance in km. */
export function distanceKm(a: LatLon, b: LatLon): number {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLon = (b.lon - a.lon) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

/** "350 m", "2.4 km", "38 km". */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`
  if (km < 10) return `${km.toFixed(1)} km`
  return `${Math.round(km)} km`
}
