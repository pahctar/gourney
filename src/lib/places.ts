// Place search for Destination and "Start at" (Create trip).
// Uses Photon (OpenStreetMap data, free, no API key). Only the text typed in
// the field is sent. Search is a convenience: if it fails or is slow, the
// user's own text is used as-is.

const PHOTON = 'https://photon.komoot.io/api/'
const SEARCH_TIMEOUT_MS = 8000

export type PlaceSuggestion = { id: string; label: string; detail: string }

type PhotonFeature = {
  properties: {
    osm_id?: number
    osm_type?: string
    name?: string
    city?: string
    district?: string
    county?: string
    state?: string
    country?: string
    type?: string
  }
}

/** Destination: cities and areas. Start at: any place. */
export type PlaceKind = 'area' | 'any'

const AREA_LAYERS = ['city', 'district', 'locality', 'county', 'state', 'country']

export async function searchPlaces(query: string, kind: PlaceKind, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const q = query.trim()
  if (q.length < 2) return []
  const params = new URLSearchParams({ q, limit: '6', lang: 'en' })
  if (kind === 'area') AREA_LAYERS.forEach((l) => params.append('layer', l))

  const controller = new AbortController()
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort)
  const timer = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS)
  try {
    const res = await fetch(`${PHOTON}?${params}`, { signal: controller.signal })
    if (!res.ok) return []
    const json = (await res.json()) as { features?: PhotonFeature[] }
    const seen = new Set<string>()
    const out: PlaceSuggestion[] = []
    for (const f of json.features ?? []) {
      const p = f.properties
      if (!p.name) continue
      const parts = [p.name, kind === 'area' ? undefined : p.city ?? p.district, p.state, p.country].filter(
        (x, i, arr): x is string => Boolean(x) && arr.indexOf(x) === i,
      )
      const label = kind === 'area' ? [p.name, p.country].filter(Boolean).join(', ') : p.name
      const detail = parts.slice(1).join(', ')
      const key = `${label}|${detail}`
      if (seen.has(key)) continue
      seen.add(key)
      out.push({ id: `${p.osm_type ?? ''}${p.osm_id ?? out.length}`, label, detail })
    }
    return out
  } catch {
    return []
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}
