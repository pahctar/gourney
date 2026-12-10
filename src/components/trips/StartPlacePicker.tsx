import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FieldMessage, ThemedIcon } from '../auth/Fields'
import { borderClass, labelClass } from '../auth/styles'
import { Highlight, OsmCredit, RowIcon } from './TripFields'
import { CARET_ICON, PIN_ICON } from './tripFieldStyles'
import { DEFAULT_CENTER, distanceKm, formatDistance, searchPlaces, type LatLon, type PlaceSuggestion } from '../../lib/places'
import { getCurrentPosition, getPositionIfAllowed } from '../../lib/location'
import { TRIP_MSG } from '../../lib/tripMessages'
import type { RecentPlace } from '../../lib/recentPlaces'

const PickerMap = lazy(() => import('./PickerMap'))

/** A chosen starting point. `lat`/`lon` are null for text typed by hand. */
export type StartPlace = { label: string; detail: string; lat: number | null; lon: number | null }

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M16 10H4.5M9 5 4 10l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function LocateIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden>
      <circle cx="10" cy="10" r="5.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="10" cy="10" r="2" fill="currentColor" />
      <path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden>
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10 6v4.2l2.8 1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden>
      <circle cx="8.5" cy="8.5" r="5.75" stroke="currentColor" strokeWidth="2" />
      <path d="m13 13 4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function MapIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M7 3.5 2.5 5.2v11.3L7 14.8l6 1.7 4.5-1.7V3.5L13 5.2 7 3.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M7 3.5v11.3M13 5.2v11.3" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  )
}

function TypedIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M4 5h12M10 5v11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

const rowClass =
  'flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-frog/15 focus:outline-none focus-visible:bg-frog/15'

/**
 * Figma "Start at" field: looks like the other fields, but opens the picker.
 */
export function StartPlaceField({
  label,
  placeholder,
  value,
  onChange,
  near,
  recents,
  disabled,
  error,
  className = '',
}: {
  label: string
  placeholder: string
  value: StartPlace | null
  onChange: (value: StartPlace | null) => void
  /** The destination's position: where the map opens if nothing better. */
  near: LatLon | null
  recents: RecentPlace[]
  disabled?: boolean
  error?: string
  className?: string
}) {
  const id = useId()
  const msgId = `${id}-msg`
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)

  return (
    <div className={className}>
      <label id={`${id}-label`} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <button
          ref={buttonRef}
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-labelledby={`${id}-label ${id}-value`}
          aria-describedby={error ? msgId : undefined}
          onClick={() => setOpen(true)}
          className={`flex h-10 w-full items-center rounded-field border-2 bg-whiteout pl-[45px] pr-[30px] text-left text-[14px] font-medium focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:bg-feather ${borderClass(Boolean(error))}`}
        >
          <ThemedIcon icon={PIN_ICON} className="pointer-events-none absolute left-[20px] top-[14px]" />
          <span
            id={`${id}-value`}
            className={`truncate ${value ? 'text-nordic dark:text-whiteout' : 'text-nordic/20 dark:text-ulthuan/20'}`}
          >
            {value?.label || placeholder}
          </span>
          <span className="absolute right-[7px] top-1/2 flex size-6 -translate-y-1/2 items-center justify-center">
            <ThemedIcon icon={CARET_ICON} />
          </span>
        </button>
      </div>
      <FieldMessage id={msgId} error={error} />
      {open && (
        <StartPlacePicker
          near={near}
          recents={recents}
          onClose={() => {
            setOpen(false)
            buttonRef.current?.focus()
          }}
          onChoose={(place) => {
            onChange(place)
            setOpen(false)
            buttonRef.current?.focus()
          }}
        />
      )}
    </div>
  )
}

/**
 * Grab-style picker: search, "Current location", "Recent", and "Choose on
 * map" (a map with a fixed centre pin). Full screen on phones, a 520px card
 * on larger screens.
 */
export function StartPlacePicker({
  near,
  recents,
  onClose,
  onChoose,
  purpose = 'start',
}: {
  near: LatLon | null
  /** 'start' (a day's starting point) or 'destination' (a stop in the sheet). */
  purpose?: 'start' | 'destination'
  recents: RecentPlace[]
  onClose: () => void
  onChoose: (place: StartPlace) => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PlaceSuggestion[]>([])
  const [searching, setSearching] = useState(false)
  const [failed, setFailed] = useState(false)
  const [me, setMe] = useState<LatLon | null>(null)
  const [locating, setLocating] = useState(false)
  const [locError, setLocError] = useState<string | null>(null)
  const [map, setMap] = useState<{ at: LatLon; zoom: number } | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const titleId = useId()
  const mapRef = useRef(map)
  mapRef.current = map
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  // Distances use the device's position, but only if location was already
  // allowed (no prompt just for opening the picker).
  useEffect(() => {
    let live = true
    getPositionIfAllowed().then((p) => live && p && setMe(p))
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    searchRef.current?.focus()
    // Escape: map → list → closed. Capture phase so the Create trip pop-up
    // underneath doesn't also close. Tab stays inside the picker.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        if (mapRef.current) setMap(null)
        else closeRef.current()
      } else if (e.key === 'Tab' && panelRef.current) {
        e.stopPropagation()
        const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
        if (items.length === 0) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [])

  // Back from the map: focus the search box again.
  useEffect(() => {
    if (!map) searchRef.current?.focus()
  }, [map])

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([])
      setSearching(false)
      return
    }
    setSearching(true)
    const controller = new AbortController()
    const t = setTimeout(async () => {
      let found: PlaceSuggestion[] = []
      let down = false
      try {
        found = await searchPlaces(query, 'any', { signal: controller.signal, near: me ?? near, limit: 8 })
      } catch {
        down = true
      }
      if (!controller.signal.aborted) {
        setResults(found)
        setFailed(down)
        setSearching(false)
      }
    }, 250)
    return () => {
      clearTimeout(t)
      controller.abort()
    }
  }, [query, me, near])

  async function useCurrentLocation() {
    setLocError(null)
    setLocating(true)
    try {
      const at = await getCurrentPosition()
      setMe(at)
      setMap({ at, zoom: 17 })
    } catch (err) {
      setLocError(err === 'off' ? TRIP_MSG.locationOff : TRIP_MSG.locationFailed)
    } finally {
      setLocating(false)
    }
  }

  const typed = query.trim()
  const from = me

  return createPortal(
    <div
      className="fixed inset-0 z-[45] flex items-stretch justify-center bg-nordic/20 sm:items-center sm:p-6 dark:bg-black/40"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex h-full w-full flex-col overflow-hidden bg-whiteout sm:h-[min(640px,calc(100dvh-48px))] sm:max-w-[520px] sm:rounded-card sm:border-[3px] sm:border-frog/15 sm:shadow-[0_0_40px_0_rgba(0,51,68,0.2)] dark:bg-feather sm:dark:border-ulthuan/10"
      >
        <h2 id={titleId} className="sr-only">
          {map ? 'Choose on map' : purpose === 'start' ? 'Choose a starting point' : 'Choose a destination'}
        </h2>
        {map ? (
          <Suspense
            fallback={
              <p role="status" className="m-auto text-[13px] text-nordic/50 dark:text-whiteout/50">
                Loading map…
              </p>
            }
          >
            <PickerMap
              initial={map.at}
              zoom={map.zoom}
              confirmLabel={purpose === 'start' ? 'Choose this starting point' : 'Choose this destination'}
              onBack={() => setMap(null)}
              onChoose={(p) => onChoose({ label: p.name, detail: p.detail, lat: p.lat, lon: p.lon })}
            />
          </Suspense>
        ) : (
          <>
            <div className="flex items-center gap-2 border-b border-nordic/[0.08] px-3 pb-3 pt-[max(12px,env(safe-area-inset-top))] dark:border-ulthuan/10">
              <button
                type="button"
                aria-label="Back"
                onClick={onClose}
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-nordic hover:bg-frog/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-frog dark:text-whiteout"
              >
                <BackIcon />
              </button>
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-nordic/40 dark:text-whiteout/40">
                  <SearchIcon />
                </span>
                <input
                  ref={searchRef}
                  type="search"
                  name={`place-search-${purpose}`}
                  aria-label="Search a place"
                  placeholder="Search a place"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={120}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="block h-10 w-full appearance-none rounded-field border-2 border-frog/15 bg-nordic/[0.03] pl-10 pr-4 text-[14px] font-medium text-nordic placeholder:text-nordic/30 focus:border-frog focus:outline-none dark:border-ulthuan/10 dark:bg-ulthuan/[0.04] dark:text-whiteout dark:placeholder:text-ulthuan/30 dark:focus:border-frog"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pb-24">
              {typed.length < 2 ? (
                <>
                  <button type="button" onClick={useCurrentLocation} disabled={locating} className={`${rowClass} disabled:opacity-70`}>
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-frog/30 text-tealkiss dark:text-frog">
                      <LocateIcon />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-semibold text-nordic dark:text-whiteout">Current location</span>
                      <span className="block text-[12px] text-nordic/50 dark:text-whiteout/50">
                        {locating ? 'Finding you…' : 'Use where you are now'}
                      </span>
                    </span>
                  </button>
                  {locError && (
                    <p role="alert" className="px-4 pb-2 pl-[60px] text-[12px] text-error dark:text-error-dark">
                      {locError}
                    </p>
                  )}
                  {recents.length > 0 && (
                    <>
                      <h3 className="px-4 pb-1 pt-4 text-[12px] font-semibold text-nordic/50 dark:text-whiteout/50">Recent</h3>
                      <ul className="divide-y divide-nordic/[0.08] dark:divide-ulthuan/10">
                        {recents.map((r) => (
                          <li key={r.label}>
                            <button type="button" className={rowClass} onClick={() => onChoose({ ...r })}>
                              <RowIcon>
                                <ClockIcon />
                              </RowIcon>
                              <span className="min-w-0">
                                <span className="block truncate text-[14px] font-semibold text-nordic dark:text-whiteout">{r.label}</span>
                                {r.detail && <span className="block truncate text-[12px] text-nordic/50 dark:text-whiteout/50">{r.detail}</span>}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </>
              ) : (
                <>
                  <ul aria-label="Places" className="divide-y divide-nordic/[0.08] dark:divide-ulthuan/10">
                    {results.map((s) => (
                      <li key={s.id}>
                        <button
                          type="button"
                          className={rowClass}
                          onClick={() => onChoose({ label: s.name, detail: s.detail, lat: s.lat, lon: s.lon })}
                        >
                          <RowIcon>
                            <ThemedIcon icon={PIN_ICON} />
                          </RowIcon>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14px]">
                              <Highlight text={s.name} query={typed} />
                            </span>
                            {s.detail && <span className="block truncate text-[12px] text-nordic/50 dark:text-whiteout/50">{s.detail}</span>}
                          </span>
                          {from && (
                            <span className="shrink-0 text-[12px] text-nordic/50 dark:text-whiteout/50">
                              {formatDistance(distanceKm(from, s))}
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                    <li>
                      <button type="button" className={rowClass} onClick={() => onChoose({ label: typed, detail: '', lat: null, lon: null })}>
                        <RowIcon>
                          <TypedIcon />
                        </RowIcon>
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-semibold text-nordic dark:text-whiteout">Use “{typed}”</span>
                          <span className="block text-[12px] text-nordic/50 dark:text-whiteout/50">Without a map position</span>
                        </span>
                      </button>
                    </li>
                  </ul>
                  <p role="status" className="px-4 py-3 text-[12px] text-nordic/50 dark:text-whiteout/50">
                    {searching ? 'Searching…' : failed ? "Couldn't reach place search. Check your connection." : results.length === 0 ? 'No places found.' : ''}
                  </p>
                  <OsmCredit className="px-4" />
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMap({ at: me ?? near ?? DEFAULT_CENTER, zoom: me || near ? 15 : 12 })}
              className="absolute bottom-[max(20px,env(safe-area-inset-bottom))] left-1/2 flex h-11 -translate-x-1/2 items-center gap-2 rounded-full bg-nordic px-5 text-[14px] font-semibold text-whiteout shadow-[0_6px_20px_rgba(0,51,68,0.25)] hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-frog focus-visible:ring-offset-2 dark:bg-ulthuan dark:text-feather"
            >
              <MapIcon />
              Choose on map
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}
