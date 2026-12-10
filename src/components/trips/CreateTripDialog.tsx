import { useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Modal } from '../app/Modal'
import { TextField } from '../auth/Fields'
import { FormError } from '../auth/Buttons'
import { PlaceField, TripDateField } from './TripFields'
import { StartPlaceField, type StartPlace } from './StartPlacePicker'
import { useAuth } from '../../lib/auth'
import type { LatLon } from '../../lib/places'
import { loadRecentPlaces, saveRecentPlace } from '../../lib/recentPlaces'
import { createTrip, tripErrorMessage } from '../../lib/trips'
import { addDaysIso, checkTripRange, MAX_TRIP_DAYS, parseTripDate } from '../../lib/tripDates'
import { TRIP_MSG } from '../../lib/tripMessages'
import pencilLight from '../../assets/gourney/plan-field-pencil-light.svg'
import pencilDark from '../../assets/gourney/plan-field-pencil-dark.svg'

type Errors = { name?: string; destination?: string; first?: string; last?: string }

/** Green 340×40 button used in the trip pop-ups ("Create a trip!", "Save"). */
export const dialogButton =
  'mt-[28px] flex h-10 w-full items-center justify-center rounded-field bg-frog text-[14px] font-medium text-whiteout transition hover:brightness-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 dark:text-nordic dark:focus-visible:ring-offset-feather'

/**
 * Figma "Create Trip": Trip name, Destination | Start at, First day | Last day,
 * "Create a trip!". On success opens the new trip's Planning page.
 */
export function CreateTripDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [destination, setDestination] = useState('')
  const [destinationPoint, setDestinationPoint] = useState<LatLon | null>(null)
  const [start, setStart] = useState<StartPlace | null>(null)
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const lastRef = useRef<HTMLInputElement>(null)
  const { user } = useAuth()
  const recents = useMemo(() => loadRecentPlaces(user?.id), [user?.id])

  const firstIso = (() => {
    const r = parseTripDate(first)
    return r.ok ? r.value : null
  })()
  const lastIso = (() => {
    const r = parseTripDate(last)
    return r.ok ? r.value : null
  })()
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    const next: Errors = {}
    if (!name.trim()) next.name = TRIP_MSG.nameRequired
    if (!destination.trim()) next.destination = TRIP_MSG.destinationRequired
    const f = parseTripDate(first)
    const l = parseTripDate(last)
    if (!f.ok) next.first = f.error
    if (!l.ok) next.last = l.error
    if (f.ok && l.ok) {
      const rangeError = checkTripRange(f.value, l.value)
      if (rangeError) next.last = rangeError
    }
    setErrors(next)
    setFormError(null)
    if (Object.keys(next).length > 0 || !f.ok || !l.ok) return

    setBusy(true)
    try {
      const startPoint = start && start.lat !== null && start.lon !== null ? { lat: start.lat, lon: start.lon } : null
      const id = await createTrip({
        name,
        destination,
        startPlace: start?.label ?? '',
        startDate: f.value,
        endDate: l.value,
        destinationPoint,
        startPoint,
      })
      if (start) saveRecentPlace(user?.id, { ...start })
      navigate(`/trips/${id}`, { replace: true })
    } catch (err) {
      setFormError(tripErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Start a new trip" subtitle="Enter your destination and dates" onClose={onClose} busy={busy}>
      <form noValidate onSubmit={onSubmit} className="mt-6">
        <TextField
          label="Trip name"
          placeholder="trip name"
          icon={{ light: pencilLight, dark: pencilDark }}
          maxLength={60}
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          disabled={busy}
        />
        <div className="mt-[13px] grid grid-cols-2 items-start gap-[10px]">
          <PlaceField
            label="Destination"
            placeholder="city/area"
            kind="area"
            value={destination}
            onChange={(text, place) => {
              setDestination(text)
              setDestinationPoint(place ? { lat: place.lat, lon: place.lon } : null)
            }}
            error={errors.destination}
            disabled={busy}
            listClassName="left-0 w-[calc(200%+10px)]"
          />
          <StartPlaceField
            label="Start at"
            placeholder="starting point"
            value={start}
            onChange={setStart}
            near={destinationPoint}
            recents={recents}
            disabled={busy}
          />
        </div>
        <div className="mt-[13px] grid grid-cols-2 items-start gap-[10px]">
          <TripDateField
            label="First day"
            value={first}
            onChange={setFirst}
            onPick={(iso) => {
              // Keep the last day only if it still fits; then pick it next.
              if (lastIso && (lastIso < iso || lastIso > addDaysIso(iso, MAX_TRIP_DAYS - 1))) setLast('')
              lastRef.current?.focus()
            }}
            rangeStart={firstIso}
            rangeEnd={lastIso}
            error={errors.first}
            disabled={busy}
          />
          <TripDateField
            label="Last day"
            value={last}
            onChange={setLast}
            inputRef={lastRef}
            align="right"
            rangeStart={firstIso}
            rangeEnd={lastIso}
            min={firstIso}
            max={firstIso ? addDaysIso(firstIso, MAX_TRIP_DAYS - 1) : null}
            error={errors.last}
            disabled={busy}
          />
        </div>
        {formError && (
          <div className="mt-4">
            <FormError message={formError} />
          </div>
        )}
        <button type="submit" disabled={busy} className={dialogButton}>
          {busy ? 'Creating…' : 'Create a trip!'}
        </button>
      </form>
    </Modal>
  )
}
