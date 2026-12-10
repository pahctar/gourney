// Trip date helpers: the DD/MM/YY boxes in Create trip, and the date texts
// shown on the Planning page and trip cards. All dates are plain calendar
// dates (ISO yyyy-mm-dd); they are built in UTC so time zones can't shift them.

import { TRIP_MSG } from './tripMessages'

export const MAX_TRIP_DAYS = 30

export type DateResult = { ok: true; value: string } | { ok: false; error: string }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/**
 * Formats what the user types into "DD/MM/YY" as they type: digits only,
 * slashes added automatically. Accepts a 4-digit year too (DD/MM/YYYY).
 */
export function maskTripDate(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
  if (digits.length <= 2) return parts[0]
  if (digits.length <= 4) return `${parts[0]}/${parts[1]}`
  return `${parts[0]}/${parts[1]}/${parts[2]}`
}

/**
 * "23/12/26" or "23/12/2026" → "2026-12-23".
 * Empty or partial → "Enter a full date."; impossible (31/02) → "Enter a real date."
 * Two-digit years are 20YY.
 */
export function parseTripDate(text: string): DateResult {
  const t = text.trim()
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(t)
  if (!m) return { ok: false, error: TRIP_MSG.dateIncomplete }
  const dd = Number(m[1])
  const mm = Number(m[2])
  const yyyy = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])
  const date = new Date(Date.UTC(yyyy, mm - 1, dd))
  const real = date.getUTCFullYear() === yyyy && date.getUTCMonth() === mm - 1 && date.getUTCDate() === dd
  if (!real || yyyy < 2000 || yyyy > 2099) return { ok: false, error: TRIP_MSG.dateInvalid }
  return { ok: true, value: toIso(date) }
}

function toIso(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

function fromIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

/** Number of days in the trip, counting both ends (23 → 24 is 2 days). */
export function tripLength(startIso: string, endIso: string): number {
  return Math.round((fromIso(endIso).getTime() - fromIso(startIso).getTime()) / 86_400_000) + 1
}

/** Checks the first/last day pair: order and the 30-day limit. */
export function checkTripRange(startIso: string, endIso: string): string | null {
  const n = tripLength(startIso, endIso)
  if (n < 1) return TRIP_MSG.dateOrder
  if (n > MAX_TRIP_DAYS) return TRIP_MSG.tooLong
  return null
}

/**
 * Figma style: "December 23-24, 2025". Longer forms when the trip crosses a
 * month ("December 30 – January 2, 2026") or a year
 * ("December 30, 2025 – January 2, 2026"); one day: "December 23, 2025".
 */
export function formatTripDates(startIso: string, endIso: string): string {
  const s = fromIso(startIso)
  const e = fromIso(endIso)
  const sm = MONTHS[s.getUTCMonth()]
  const em = MONTHS[e.getUTCMonth()]
  const sd = s.getUTCDate()
  const ed = e.getUTCDate()
  const sy = s.getUTCFullYear()
  const ey = e.getUTCFullYear()
  if (startIso === endIso) return `${sm} ${sd}, ${sy}`
  if (sy !== ey) return `${sm} ${sd}, ${sy} – ${em} ${ed}, ${ey}`
  if (sm !== em) return `${sm} ${sd} – ${em} ${ed}, ${ey}`
  return `${sm} ${sd}-${ed}, ${ey}`
}

/** Day tab text, Figma style: "Day 1 - 23 Wed". */
export function dayLabel(startIso: string, dayNumber: number): string {
  const d = fromIso(startIso)
  d.setUTCDate(d.getUTCDate() + dayNumber - 1)
  return `Day ${dayNumber} - ${d.getUTCDate()} ${WEEKDAYS[d.getUTCDay()]}`
}

// ---------------------------------------------------------------------------
// Pop-up calendar helpers.

/** "2026-12-23" → "23/12/26" (the text the date boxes show). */
export function isoToTripText(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y.slice(2)}`
}

/** Today's date where the user is, as ISO. */
export function todayIso(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function addDaysIso(iso: string, days: number): string {
  const d = fromIso(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return toIso(d)
}

/** "December 2025". `month` is 0–11. */
export function monthTitle(year: number, month: number): string {
  return `${MONTHS[month]} ${year}`
}

/** "Saturday, 20 December 2025" for screen readers. */
export function longDateLabel(iso: string): string {
  const d = fromIso(iso)
  const day = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getUTCDay()]
  return `${day}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

/**
 * The weeks of a month for a Sunday-first calendar: ISO dates, with null for
 * the blank cells before the 1st and after the last day.
 */
export function monthWeeks(year: number, month: number): (string | null)[][] {
  const first = new Date(Date.UTC(year, month, 1))
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const cells: (string | null)[] = Array(first.getUTCDay()).fill(null)
  for (let day = 1; day <= daysInMonth; day++) cells.push(toIso(new Date(Date.UTC(year, month, day))))
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks: (string | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}
