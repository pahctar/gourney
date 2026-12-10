import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MAP_TILES, reverseGeocode, type LatLon, type PlaceSuggestion } from '../../lib/places'
import { getCurrentPosition } from '../../lib/location'
import { TRIP_MSG } from '../../lib/tripMessages'
import { dialogButton } from './CreateTripDialog'
import { BackIcon, LocateIcon } from './StartPlacePicker'

/** Fixed pin in the middle of the map (the map moves under it). */
function CentrePin({ lifted }: { lifted: boolean }) {
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-[500]" aria-hidden>
      <span className="absolute -left-[7px] -top-[3px] block h-[6px] w-[14px] rounded-[50%] bg-nordic/30 blur-[1px]" />
      <svg
        width="36"
        height="44"
        viewBox="0 0 36 44"
        className={`absolute -left-[18px] -top-[44px] drop-shadow-[0_3px_4px_rgba(0,51,68,0.3)] transition-transform duration-150 ${lifted ? '-translate-y-2' : ''}`}
      >
        <path
          d="M18 0C8.06 0 0 7.7 0 17.2 0 29 15.1 41.6 16.6 42.9a2.1 2.1 0 0 0 2.8 0C20.9 41.6 36 29 36 17.2 36 7.7 27.94 0 18 0Z"
          className="fill-tealkiss dark:fill-frog"
        />
        <circle cx="18" cy="17" r="6.5" className="fill-whiteout dark:fill-feather" />
      </svg>
    </div>
  )
}

type Spot = { state: 'loading' } | { state: 'found'; place: PlaceSuggestion } | { state: 'none'; at: LatLon }

/**
 * "Choose on map": drag the map under the centre pin; the card at the bottom
 * names the nearest place. OpenStreetMap tiles via Leaflet.
 */
export default function PickerMap({
  initial,
  zoom,
  onBack,
  onChoose,
  confirmLabel = 'Choose this starting point',
}: {
  initial: LatLon
  zoom: number
  confirmLabel?: string
  onBack: () => void
  onChoose: (place: PlaceSuggestion) => void
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const [center, setCenter] = useState<LatLon>(initial)
  const [moving, setMoving] = useState(false)
  const [spot, setSpot] = useState<Spot>({ state: 'loading' })
  const [error, setError] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const map = L.map(box, { zoomControl: false, attributionControl: true }).setView([initial.lat, initial.lon], zoom)
    map.attributionControl.setPrefix(false)
    L.control.zoom({ position: 'topright' }).addTo(map)
    let failed = 0
    L.tileLayer(MAP_TILES.url, { maxZoom: MAP_TILES.maxZoom, attribution: MAP_TILES.attribution })
      .on('tileerror', () => {
        failed += 1
        if (failed >= 3) setError(TRIP_MSG.mapFailed)
      })
      .on('tileload', () => {
        failed = 0
        setError((e) => (e === TRIP_MSG.mapFailed ? null : e))
      })
      .addTo(map)
    map.on('movestart', () => {
      setMoving(true)
      setSpot({ state: 'loading' })
    })
    map.on('moveend', () => {
      setMoving(false)
      const c = map.getCenter()
      setCenter({ lat: c.lat, lon: c.lng })
    })
    mapRef.current = map
    // The panel may still be laying out on the first frame.
    const t = setTimeout(() => map.invalidateSize(), 0)
    return () => {
      clearTimeout(t)
      map.remove()
      mapRef.current = null
    }
    // Only on mount: later centres come from the map itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Name the spot under the pin once the map stops moving.
  useEffect(() => {
    if (moving) return
    const controller = new AbortController()
    setSpot({ state: 'loading' })
    const t = setTimeout(async () => {
      const place = await reverseGeocode(center, controller.signal)
      if (controller.signal.aborted) return
      setSpot(place ? { state: 'found', place } : { state: 'none', at: center })
    }, 350)
    return () => {
      clearTimeout(t)
      controller.abort()
    }
  }, [center, moving])

  async function locate() {
    setLocating(true)
    try {
      const at = await getCurrentPosition()
      setError(null)
      mapRef.current?.setView([at.lat, at.lon], 17)
    } catch (err) {
      setError(err === 'off' ? TRIP_MSG.locationOff : TRIP_MSG.locationFailed)
    } finally {
      setLocating(false)
    }
  }

  const pinned: PlaceSuggestion | null =
    spot.state === 'found'
      ? spot.place
      : spot.state === 'none'
        ? {
            id: 'pin',
            name: 'Pinned location',
            label: 'Pinned location',
            detail: `${spot.at.lat.toFixed(5)}, ${spot.at.lon.toFixed(5)}`,
            lat: spot.at.lat,
            lon: spot.at.lon,
          }
        : null

  const floatBtn =
    'flex size-11 items-center justify-center rounded-full bg-whiteout text-nordic shadow-[0_4px_14px_rgba(0,51,68,0.2)] hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-frog disabled:opacity-60 dark:bg-feather dark:text-whiteout'

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="relative min-h-0 flex-1">
        <div ref={boxRef} data-testid="picker-map" className="gourney-map absolute inset-0" />
        <CentrePin lifted={moving} />
        <button type="button" aria-label="Back to search" onClick={onBack} className={`absolute left-3 top-[max(12px,env(safe-area-inset-top))] z-[600] ${floatBtn}`}>
          <BackIcon />
        </button>
        {error && (
          <p
            role="alert"
            className="absolute left-1/2 top-[max(68px,calc(env(safe-area-inset-top)+56px))] z-[600] w-[calc(100%-32px)] max-w-[400px] -translate-x-1/2 rounded-[15px] bg-whiteout px-4 py-2.5 text-center text-[12px] font-medium text-error shadow-[0_4px_14px_rgba(0,51,68,0.15)] dark:bg-feather dark:text-error-dark"
          >
            {error}
          </p>
        )}
        <button
          type="button"
          aria-label="Go to my location"
          onClick={locate}
          disabled={locating}
          className={`absolute bottom-[52px] right-3 z-[600] text-tealkiss dark:text-frog ${floatBtn}`}
        >
          <LocateIcon size={20} />
        </button>
      </div>

      <div className="relative z-[600] -mt-5 rounded-t-[24px] bg-whiteout px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-5 shadow-[0_-6px_20px_rgba(0,51,68,0.12)] dark:bg-feather">
        <div className="flex min-h-[44px] items-start gap-3" aria-live="polite">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-frog/30 text-tealkiss dark:text-frog">
            <svg width="14" height="17" viewBox="0 0 36 44" aria-hidden>
              <path d="M18 0C8.06 0 0 7.7 0 17.2 0 29 15.1 41.6 16.6 42.9a2.1 2.1 0 0 0 2.8 0C20.9 41.6 36 29 36 17.2 36 7.7 27.94 0 18 0Z" fill="currentColor" />
            </svg>
          </span>
          {pinned ? (
            <span className="min-w-0">
              <span className="block truncate text-[16px] font-bold text-nordic dark:text-whiteout">
                {spot.state === 'found' ? `Near ${pinned.name}` : pinned.name}
              </span>
              <span className="block truncate text-[13px] text-nordic/50 dark:text-whiteout/50">{pinned.detail}</span>
            </span>
          ) : (
            <span className="pt-1.5 text-[14px] text-nordic/50 dark:text-whiteout/50">Finding the place…</span>
          )}
        </div>
        <button type="button" disabled={!pinned} onClick={() => pinned && onChoose(pinned)} className={`${dialogButton} !mt-4`}>
          {confirmLabel}
        </button>
      </div>
    </div>
  )
}
