import { supabase } from './supabase'
import { withTimeout } from './timeout'
import { isAcceptableAvatar } from './avatar'
import { authLikeMessage } from './tripErrors'
import type { LatLon } from './places'

export type TripRole = 'owner' | 'editor' | 'viewer'

export type Trip = {
  id: string
  owner_id: string
  name: string
  destination: string
  start_date: string
  end_date: string
  cover_url: string | null
}

export type TripDay = {
  trip_id: string
  day_number: number
  start_time: string
  start_place: string | null
}

export type Traveler = {
  user_id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  role: TripRole
}

export type TripCardData = Trip & { travelers: number }

export type TripDetails = {
  trip: Trip
  days: TripDay[]
  travelers: Traveler[]
  role: TripRole
}

const TRIP_COLUMNS = 'id, owner_id, name, destination, start_date, end_date, cover_url'

export type NewTrip = {
  name: string
  destination: string
  startPlace: string
  startDate: string
  endDate: string
  /** Map positions, when the place was picked from search or the map. */
  destinationPoint?: LatLon | null
  startPoint?: LatLon | null
}

/** Creates the trip (owner + one day per date) and returns its id. */
export async function createTrip(input: NewTrip): Promise<string> {
  const { data, error } = await withTimeout(
    supabase.rpc('create_trip', {
      trip_name: input.name.trim(),
      destination: input.destination.trim(),
      start_place: input.startPlace.trim() || null,
      start_date: input.startDate,
      end_date: input.endDate,
      // Only sent when known, so the call also works before the
      // 20261210000003 migration has been run.
      ...(input.destinationPoint && { destination_lat: input.destinationPoint.lat, destination_lon: input.destinationPoint.lon }),
      ...(input.startPoint && input.startPlace.trim() && { start_lat: input.startPoint.lat, start_lon: input.startPoint.lon }),
    }),
  )
  if (error) throw error
  return data as string
}

/** The user's trips (any role), soonest first, with the number of travellers. */
export async function listMyTrips(): Promise<TripCardData[]> {
  const { data, error } = await withTimeout(
    supabase.from('trips').select(`${TRIP_COLUMNS}, trip_members(count)`).order('start_date', { ascending: true }),
  )
  if (error) throw error
  return (data ?? []).map((row) => {
    const { trip_members, ...trip } = row as Trip & { trip_members: { count: number }[] }
    return { ...trip, travelers: trip_members?.[0]?.count ?? 1 }
  })
}

/** Everything the Planning header needs. Returns null when the trip doesn't exist or the user isn't on it. */
export async function fetchTripDetails(id: string): Promise<TripDetails | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const [tripRes, daysRes, travelersRes] = await withTimeout(
    Promise.all([
      supabase.from('trips').select(TRIP_COLUMNS).eq('id', id).maybeSingle(),
      supabase.from('trip_days').select('trip_id, day_number, start_time, start_place').eq('trip_id', id).order('day_number'),
      supabase.rpc('trip_travelers', { trip: id }),
    ]),
  )
  if (tripRes.error) throw tripRes.error
  if (!tripRes.data) return null
  if (daysRes.error) throw daysRes.error
  if (travelersRes.error) throw travelersRes.error

  const { data: auth } = await supabase.auth.getSession()
  const me = auth.session?.user.id
  const travelers = (travelersRes.data ?? []) as Traveler[]
  const role = travelers.find((t) => t.user_id === me)?.role ?? 'viewer'
  return { trip: tripRes.data as Trip, days: (daysRes.data ?? []) as TripDay[], travelers, role }
}

/** Renames the trip and/or sets its cover. */
export async function updateTrip(id: string, changes: { name?: string; cover_url?: string | null }): Promise<Trip> {
  const patch: { name?: string; cover_url?: string | null } = { ...changes }
  if (patch.name !== undefined) patch.name = patch.name.trim()
  const { data, error } = await withTimeout(supabase.from('trips').update(patch).eq('id', id).select(TRIP_COLUMNS).single())
  if (error) throw error
  return data as Trip
}

// ---------------------------------------------------------------------------
// Cover photos: same limits as avatars (JPG/PNG/WebP, up to 5 MB). Cropped to
// the cover shape (37:24, Figma 185×120) and saved as a 1200px-wide JPEG.
// ---------------------------------------------------------------------------
export const isAcceptableCover = isAcceptableAvatar
const COVER_W = 1200
const COVER_H = Math.round((COVER_W * 120) / 185)

export async function toCoverJpeg(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const target = COVER_W / COVER_H
    const iw = img.naturalWidth
    const ih = img.naturalHeight
    let sw = iw
    let sh = iw / target
    if (sh > ih) {
      sh = ih
      sw = ih * target
    }
    const sx = (iw - sw) / 2
    const sy = (ih - sh) / 2
    const outW = Math.min(COVER_W, Math.round(sw))
    const outH = Math.round(outW / target)
    const canvas = document.createElement('canvas')
    canvas.width = outW
    canvas.height = outH
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas not available')
    ctx.imageSmoothingQuality = 'high'
    ctx.fillStyle = '#FBFBFB'
    ctx.fillRect(0, 0, outW, outH)
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), 'image/jpeg', 0.88),
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Uploads a processed cover to "<trip id>/cover-<time>.jpg" and returns its public URL and path. */
export async function uploadTripCover(tripId: string, file: File): Promise<{ url: string; path: string }> {
  const blob = await toCoverJpeg(file)
  const path = `${tripId}/cover-${Date.now()}.jpg`
  const { error } = await withTimeout(
    supabase.storage.from('trip-covers').upload(path, blob, { contentType: 'image/jpeg', upsert: false, cacheControl: '31536000' }),
  )
  if (error) throw error
  const { data } = supabase.storage.from('trip-covers').getPublicUrl(path)
  return { url: data.publicUrl, path }
}

/** Best effort: removes a cover file we no longer use. */
export async function removeTripCover(path: string | null): Promise<void> {
  if (!path) return
  try {
    await withTimeout(supabase.storage.from('trip-covers').remove([path]))
  } catch {
    // An unused file left behind is harmless.
  }
}

export function coverPathFromUrl(url: string | null | undefined): string | null {
  if (!url) return null
  const marker = '/storage/v1/object/public/trip-covers/'
  const i = url.indexOf(marker)
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length))
}

export { authLikeMessage as tripErrorMessage }
