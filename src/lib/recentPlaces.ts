// "Recent" starting points in the Start at picker. Kept on this device only
// (per signed-in user); a convenience, so storage errors are ignored.

/** Same shape as a chosen starting point; lat/lon are null for typed text. */
export type RecentPlace = { label: string; detail: string; lat: number | null; lon: number | null }

const MAX = 5
const key = (userId: string) => `gourney:recent-starts:${userId}`

export function loadRecentPlaces(userId: string | undefined): RecentPlace[] {
  if (!userId) return []
  try {
    const raw = window.localStorage.getItem(key(userId))
    const list = raw ? (JSON.parse(raw) as RecentPlace[]) : []
    return Array.isArray(list) ? list.filter((p) => p && typeof p.label === 'string').slice(0, MAX) : []
  } catch {
    return []
  }
}

export function saveRecentPlace(userId: string | undefined, place: RecentPlace): void {
  if (!userId || !place.label.trim()) return
  try {
    const rest = loadRecentPlaces(userId).filter((p) => p.label !== place.label)
    window.localStorage.setItem(key(userId), JSON.stringify([place, ...rest].slice(0, MAX)))
  } catch {
    // Private mode / storage full: recents are optional.
  }
}
