// Stops on the Planning sheet, and the times worked out from them.
//
// Each row is one leg: leave the previous place ("Start at"), travel to the
// Destination, stay there. A row leaves when the row above has finished its
// stay (or at the day's start time for the first row), unless the row has
// its own start time typed in (a gap, e.g. waiting for a boat).

import { supabase } from './supabase'
import { withTimeout } from './timeout'
import type { TripDay } from './trips'

export const TRAVEL_MODES = ['car', 'taxi', 'motorcycle', 'mrt_bts', 'train', 'bus', 'boat', 'bicycle', 'walk', 'plane'] as const
export type TravelMode = (typeof TRAVEL_MODES)[number]

export const TRAVEL_LABELS: Record<TravelMode, string> = {
  car: 'car',
  taxi: 'taxi',
  motorcycle: 'motorcycle',
  mrt_bts: 'MRT/BTS',
  train: 'train',
  bus: 'bus',
  boat: 'boat',
  bicycle: 'bicycle',
  walk: 'walk',
  plane: 'plane',
}

export type Stop = {
  id: string
  trip_id: string
  day_number: number
  position: number
  destination: string
  travel_mode: TravelMode | null
  travel_minutes: number | null
  stay_minutes: number | null
  /** "HH:MM:SS" when the row has its own start time. */
  start_time_override: string | null
  note: string
  /** Map position of the destination; null when typed by hand. */
  dest_lat: number | null
  dest_lon: number | null
}

export type StopPatch = Partial<
  Pick<Stop, 'day_number' | 'position' | 'destination' | 'dest_lat' | 'dest_lon' | 'travel_mode' | 'travel_minutes' | 'stay_minutes' | 'start_time_override' | 'note'>
>

const STOP_COLUMNS =
  'id, trip_id, day_number, position, destination, travel_mode, travel_minutes, stay_minutes, start_time_override, note, dest_lat, dest_lon'

export async function listStops(tripId: string): Promise<Stop[]> {
  const { data, error } = await withTimeout(
    supabase
      .from('trip_stops')
      .select(STOP_COLUMNS)
      .eq('trip_id', tripId)
      .order('day_number', { ascending: true })
      .order('position', { ascending: true }),
  )
  if (error) throw error
  return (data ?? []) as Stop[]
}

export async function addStop(tripId: string, dayNumber: number, position: number): Promise<Stop> {
  const { data, error } = await withTimeout(
    supabase.from('trip_stops').insert({ trip_id: tripId, day_number: dayNumber, position }).select(STOP_COLUMNS).single(),
  )
  if (error) throw error
  return data as Stop
}

export async function updateStop(id: string, patch: StopPatch): Promise<void> {
  const { error } = await withTimeout(supabase.from('trip_stops').update(patch).eq('id', id))
  if (error) throw error
}

export async function deleteStop(id: string): Promise<void> {
  const { error } = await withTimeout(supabase.from('trip_stops').delete().eq('id', id))
  if (error) throw error
}

export type DayPatch = Partial<{ start_time: string; start_place: string | null; start_lat: number | null; start_lon: number | null }>

export async function updateDay(tripId: string, dayNumber: number, patch: DayPatch): Promise<void> {
  const { error } = await withTimeout(
    supabase.from('trip_days').update(patch).eq('trip_id', tripId).eq('day_number', dayNumber),
  )
  if (error) throw error
}

// ---------------------------------------------------------------------------
// Times

/** "09:05" or "09:05:00" → minutes after midnight; null if not a time. */
export function parseClock(text: string | null | undefined): number | null {
  const m = /^(\d{1,2})[:.](\d{2})(?::\d{2})?$/.exec((text ?? '').trim())
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return h * 60 + min
}

/** Keeps typed text clock-shaped: "0830" → "08:30", "8.30" → "8:30". */
export function typeClock(text: string): string {
  const t = text.replace(/\./g, ':').replace(/[^\d:]/g, '')
  if (t.includes(':')) return t.slice(0, 5)
  return t.length > 2 ? `${t.slice(0, 2)}:${t.slice(2, 4)}` : t
}

/** Minutes after midnight → "09:05" (wraps past midnight). */
export function formatClock(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/** 365 → "6h 05m", 45 → "45m", 0 → "0m". */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

export type ScheduledStop = {
  stop: Stop
  /** The place this leg leaves from. */
  startAt: string
  /** True for the first row: "Start at" is the day's own starting point. */
  ownStart: boolean
  leave: number
  arrive: number
}

export type DaySchedule = {
  rows: ScheduledStop[]
  /** When the last stay ends. */
  end: number
  travel: number
  stay: number
}

/** Works out every row's times for one day (stops already in order). */
export function scheduleDay(day: Pick<TripDay, 'start_time' | 'start_place'>, stops: Stop[]): DaySchedule {
  let cursor = parseClock(day.start_time) ?? 9 * 60
  let from = day.start_place ?? ''
  let travel = 0
  let stay = 0
  const rows = stops.map((stop, i) => {
    const leave = parseClock(stop.start_time_override) ?? cursor
    const arrive = leave + (stop.travel_minutes ?? 0)
    cursor = arrive + (stop.stay_minutes ?? 0)
    travel += stop.travel_minutes ?? 0
    stay += stop.stay_minutes ?? 0
    const row = { stop, startAt: from, ownStart: i === 0, leave, arrive }
    from = stop.destination
    return row
  })
  return { rows, end: cursor, travel, stay }
}

/** Position for a stop placed between two others (or at an end). */
export function positionBetween(before: number | null, after: number | null): number {
  if (before === null && after === null) return 1
  if (before === null) return (after as number) - 1
  if (after === null) return before + 1
  return (before + after) / 2
}
