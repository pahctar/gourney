import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { distanceKm, formatDistance, reverseGeocode, searchCredit, searchPlaces } from './places'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

function stubFetch(features: object[]) {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features }) })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('searchPlaces (Photon, no key)', () => {
  beforeEach(() => vi.stubEnv('VITE_GEOAPIFY_KEY', ''))

  it('turns Photon results into suggestions with positions', async () => {
    const fetchMock = stubFetch([
      { geometry: { coordinates: [100.6, 13.6] }, properties: { osm_type: 'R', osm_id: 1, name: 'Samut Prakan', state: 'Samut Prakan Province', country: 'Thailand' } },
      { geometry: { coordinates: [100.6, 13.6] }, properties: { osm_type: 'R', osm_id: 2, name: 'Samut Prakan', state: 'Samut Prakan Province', country: 'Thailand' } },
    ])
    const found = await searchPlaces('Samut', 'area', { near: { lat: 13.7563, lon: 100.5018 } })
    expect(found).toEqual([
      { id: 'R1', name: 'Samut Prakan', label: 'Samut Prakan, Thailand', detail: 'Samut Prakan Province, Thailand', lat: 13.6, lon: 100.6 },
    ])
    const url = new URL(fetchMock.mock.calls[0][0])
    expect(url.searchParams.get('q')).toBe('Samut')
    expect(url.searchParams.getAll('layer')).toContain('city')
    expect(url.searchParams.get('lat')).toBe('13.75630')
  })

  it('returns nothing for short text, and says so when offline', async () => {
    expect(await searchPlaces('S', 'any')).toEqual([])
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    await expect(searchPlaces('Siam', 'any')).rejects.toThrow('Place search is unavailable')
  })

  it('searches all places when no city or area matches', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [] }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ features: [{ geometry: { coordinates: [100.57, 13.68] }, properties: { name: 'Bang Kachao', state: 'Samut Prakan Province', country: 'Thailand' } }] }),
      })
    vi.stubGlobal('fetch', fetchMock)
    const found = await searchPlaces('Bang Kachao', 'area')
    expect(found.map((p) => p.label)).toEqual(['Bang Kachao, Thailand'])
    expect(new URL(fetchMock.mock.calls[0][0]).searchParams.getAll('layer')).not.toHaveLength(0)
    expect(new URL(fetchMock.mock.calls[1][0]).searchParams.getAll('layer')).toHaveLength(0)
  })
})

describe('reverseGeocode (Photon, no key)', () => {
  beforeEach(() => vi.stubEnv('VITE_GEOAPIFY_KEY', ''))

  it('names the spot but keeps the pin where it was dropped', async () => {
    stubFetch([{ geometry: { coordinates: [100.56, 13.83] }, properties: { name: 'Yaek Kor Por Aor', district: 'Bang Khen', city: 'Bangkok', country: 'Thailand' } }])
    const p = await reverseGeocode({ lat: 13.8255, lon: 100.5612 })
    expect(p).toMatchObject({ name: 'Yaek Kor Por Aor', detail: 'Bang Khen, Bangkok, Thailand', lat: 13.8255, lon: 100.5612 })
  })
})

describe('distances', () => {
  it('measures and formats', () => {
    const km = distanceKm({ lat: 13.7563, lon: 100.5018 }, { lat: 18.7883, lon: 98.9853 })
    expect(km).toBeGreaterThan(570)
    expect(km).toBeLessThan(590)
    expect(formatDistance(0.347)).toBe('350 m')
    expect(formatDistance(2.44)).toBe('2.4 km')
    expect(formatDistance(38.2)).toBe('38 km')
  })
})

describe('Geoapify (with a key)', () => {
  beforeEach(() => vi.stubEnv('VITE_GEOAPIFY_KEY', 'test-key'))

  function stubResults(results: object[]) {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ results }) })
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
  }

  it('suggests cities and areas first for Destination', async () => {
    const fetchMock = stubResults([
      { place_id: 'a', name: 'Samut Prakan Hospital', city: 'Samut Prakan', state: 'Samut Prakan Province', country: 'Thailand', result_type: 'amenity', lat: 13.6, lon: 100.6 },
      { place_id: 'b', name: 'Samut Prakan', state: 'Samut Prakan Province', country: 'Thailand', result_type: 'city', lat: 13.59, lon: 100.6 },
    ])
    const found = await searchPlaces('samut prakarn', 'area', { near: { lat: 13.7563, lon: 100.5018 } })
    expect(found.map((p) => p.label)).toEqual(['Samut Prakan, Thailand', 'Samut Prakan Hospital, Thailand'])
    expect(found[0]).toMatchObject({ name: 'Samut Prakan', detail: 'Samut Prakan Province, Thailand', lat: 13.59, lon: 100.6 })
    const url = new URL(fetchMock.mock.calls[0][0])
    expect(url.origin + url.pathname).toBe('https://api.geoapify.com/v1/geocode/autocomplete')
    expect(url.searchParams.get('text')).toBe('samut prakarn')
    expect(url.searchParams.get('apiKey')).toBe('test-key')
    expect(url.searchParams.get('bias')).toBe('proximity:100.50180,13.75630')
    expect(searchCredit()).toBe('Powered by Geoapify · © OpenStreetMap contributors')
  })

  it('shows street and area under a place for Start at', async () => {
    stubResults([
      { place_id: 'p', name: 'Siam Paragon', housenumber: '991', street: 'Rama I Road', suburb: 'Pathum Wan', city: 'Bangkok', country: 'Thailand', result_type: 'amenity', lat: 13.746, lon: 100.535 },
    ])
    const [p] = await searchPlaces('siam', 'any')
    expect(p).toMatchObject({ label: 'Siam Paragon', detail: '991 Rama I Road, Pathum Wan, Bangkok, Thailand' })
  })

  it('says so when Geoapify rejects the key or is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({}) }))
    await expect(searchPlaces('Bangkok', 'area')).rejects.toThrow('Place search is unavailable')
  })

  it('names a map position', async () => {
    const fetchMock = stubResults([{ name: 'Yaek Kor Por Aor', suburb: 'Bang Khen', city: 'Bangkok', country: 'Thailand', lat: 13.83, lon: 100.56 }])
    const p = await reverseGeocode({ lat: 13.8255, lon: 100.5612 })
    expect(p).toMatchObject({ name: 'Yaek Kor Por Aor', detail: 'Bang Khen, Bangkok, Thailand', lat: 13.8255, lon: 100.5612 })
    expect(new URL(fetchMock.mock.calls[0][0]).pathname).toBe('/v1/geocode/reverse')
  })
})
