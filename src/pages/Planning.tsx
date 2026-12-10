import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Themed } from '../components/app/AppLayout'
import { TripCover } from '../components/trips/TripCover'
import { EditTripDialog } from '../components/trips/EditTripDialog'
import { fetchTripDetails, tripErrorMessage, type Traveler, type TripDetails } from '../lib/trips'
import { dayLabel, formatTripDates } from '../lib/tripDates'
import { TRIP_MSG } from '../lib/tripMessages'
import { MSG } from '../lib/messages'
import pinLight from '../assets/gourney/plan-meta-pin-light.svg'
import pinDark from '../assets/gourney/plan-meta-pin-dark.svg'
import calendarLight from '../assets/gourney/plan-meta-calendar-light.svg'
import calendarDark from '../assets/gourney/plan-meta-calendar-dark.svg'
import editLight from '../assets/gourney/plan-title-edit-light.svg'
import editDark from '../assets/gourney/plan-title-edit-dark.svg'
import inviteLight from '../assets/gourney/plan-invite-icon-light.svg'
import inviteDark from '../assets/gourney/plan-invite-icon-dark.svg'
import travelerLight from '../assets/gourney/raster/plan-traveler-avatar-light@3x.png'
import travelerDark from '../assets/gourney/raster/plan-traveler-avatar-dark@3x.png'
import { PlanSheet } from '../components/trips/PlanSheet'

const describe = 'text-nordic/50 dark:text-whiteout/50'

/** Green buttons from the Planning frame ("Finish planning", "Invite"). */
const greenButton =
  'inline-flex items-center justify-center bg-frog font-medium text-whiteout transition hover:brightness-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog focus-visible:ring-offset-2 dark:text-nordic dark:focus-visible:ring-offset-feather'

/** 32px traveller avatar: their photo, or the Figma default figure (43px artwork includes its shadow). */
function TravelerAvatar({ traveler }: { traveler: Traveler }) {
  if (traveler.avatar_url) {
    return (
      <img
        src={traveler.avatar_url}
        alt=""
        className="relative size-8 rounded-full object-cover shadow-[0_2px_5px_rgba(0,51,68,0.2)]"
      />
    )
  }
  return (
    <span className="relative block size-8">
      <Themed light={travelerLight} dark={travelerDark} className="absolute -left-[5.5px] -top-[5.5px] size-[43px] max-w-none" />
    </span>
  )
}

/** "+1 (avatar) 2 Travelers": the owner's avatar, with a "+N" bubble for everyone else. */
function Travelers({ travelers }: { travelers: Traveler[] }) {
  const others = travelers.length - 1
  const owner = travelers[0]
  const names = travelers.map((t) => t.display_name || t.username).join(', ')
  return (
    <div className="flex items-center gap-[10px]" title={names}>
      <span className="flex items-center">
        {others > 0 && (
          <span
            aria-hidden
            className="flex size-8 items-center justify-center rounded-full bg-darkside text-[clamp(14px,1.2vw,20px)] font-medium text-ulthuan dark:bg-ulthuan dark:text-darkside"
          >
            +{others}
          </span>
        )}
        {owner && (
          <span className={others > 0 ? '-ml-[9px]' : ''}>
            <TravelerAvatar traveler={owner} />
          </span>
        )}
      </span>
      <span className={`text-[clamp(16px,0.6vw+11px,19px)] ${describe}`}>
        {travelers.length} {travelers.length === 1 ? 'Traveler' : 'Travelers'}
      </span>
    </div>
  )
}

function Header({ details, onEdit }: { details: TripDetails; onEdit: () => void }) {
  const navigate = useNavigate()
  const { trip, travelers, role } = details
  const canEdit = role === 'owner' || role === 'editor'
  const meta = `flex items-center gap-[10px] font-display text-[clamp(15px,0.6vw+10px,19px)] font-bold ${describe}`

  return (
    <header className="flex flex-wrap items-start gap-x-9 gap-y-5">
      <TripCover url={trip.cover_url} className="h-[120px] w-[185px] shrink-0" />

      <div className="min-w-[min(100%,280px)] flex-1">
        <h1 className="min-w-0 font-display text-[clamp(28px,1.4vw+18px,38px)] font-bold leading-[1.115] text-nordic dark:text-whiteout">
          <span className="break-words">{trip.name}</span>
          {canEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label="Edit trip name and cover"
              className="relative top-[3px] inline-flex size-8 items-center justify-center rounded-full align-middle hover:bg-frog/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-frog"
            >
              <Themed light={editLight} dark={editDark} className="h-[15.7px] w-[15.7px]" />
            </button>
          )}
        </h1>

        <div className="mt-2 flex flex-wrap items-center gap-x-[10px] gap-y-1">
          <span className={meta}>
            <Themed light={pinLight} dark={pinDark} className="h-[15px] w-[13px] shrink-0" />
            <span className="sr-only">Destination: </span>
            {trip.destination}
          </span>
          <span className={meta}>
            <Themed light={calendarLight} dark={calendarDark} className="h-[15px] w-4 shrink-0" />
            <span className="sr-only">Dates: </span>
            {formatTripDates(trip.start_date, trip.end_date)}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-[17px] gap-y-2">
          <Travelers travelers={travelers} />
          {role === 'owner' && (
            <Link to="/invite" className={`${greenButton} h-[29px] w-[90px] gap-[5px] rounded-[10.5px] text-[14px]`}>
              <Themed light={inviteLight} dark={inviteDark} className="h-[13px] w-[15px]" />
              Invite
            </Link>
          )}
        </div>
      </div>

      {/* Not in the title row, so its 46.5px height doesn't push the details down (Figma: it overlaps them). */}
      <button
        type="button"
        onClick={() => navigate('/home')}
        className={`${greenButton} h-[46.5px] w-[166px] shrink-0 rounded-[15.3px] text-[18.26px]`}
      >
        Finish planning
      </button>
    </header>
  )
}

/** "Day 1 - 23 Wed" tabs; the chosen day is kept in the address (?day=2). */
function DayTabs({ details, day, onDay }: { details: TripDetails; day: number; onDay: (n: number) => void }) {
  return (
    <div role="tablist" aria-label="Days" className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1">
      {details.days.map((d) => {
        const active = d.day_number === day
        return (
          <button
            key={d.day_number}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onDay(d.day_number)}
            className={`h-[33px] shrink-0 whitespace-nowrap rounded-[10.5px] px-4 text-[16px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-frog ${
              active
                ? 'bg-nordic/20 text-nordic dark:bg-ulthuan/20 dark:text-whiteout'
                : 'bg-nordic/[0.06] text-nordic/60 hover:bg-nordic/10 dark:bg-ulthuan/[0.06] dark:text-whiteout/60 dark:hover:bg-ulthuan/10'
            }`}
          >
            {dayLabel(details.trip.start_date, d.day_number)}
          </button>
        )
      })}
    </div>
  )
}

function Message({ title, hint, action }: { title: string; hint?: string; action: ReactNode }) {
  return (
    <div className="max-w-[640px] pt-6 sm:pt-12">
      <h1 className="font-display text-[30px] font-bold leading-tight text-nordic sm:text-[36px] dark:text-whiteout">{title}</h1>
      {hint && <p className={`mt-4 text-[16px] ${describe}`}>{hint}</p>}
      <div className="mt-8">{action}</div>
    </div>
  )
}

const bigButton = `${greenButton} h-14 w-[200px] rounded-field text-[22px]`

export default function Planning() {
  const { tripId = '' } = useParams()
  const [search, setSearch] = useSearchParams()
  const [details, setDetails] = useState<TripDetails | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)

  const load = useCallback(async () => {
    setState('loading')
    try {
      const found = await fetchTripDetails(tripId)
      setDetails(found)
      setState(found ? 'ready' : 'missing')
    } catch (err) {
      setError(tripErrorMessage(err))
      setState('error')
    }
  }, [tripId])

  useEffect(() => {
    void load()
  }, [load])

  if (state === 'loading') {
    return <p className={`pt-2 text-[16px] ${describe}`}>Loading trip…</p>
  }
  if (state === 'missing') {
    return (
      <Message
        title={TRIP_MSG.notFound}
        hint={TRIP_MSG.notFoundHint}
        action={
          <Link to="/home" className={bigButton}>
            Back to Home
          </Link>
        }
      />
    )
  }
  if (state === 'error' || !details) {
    return (
      <Message
        title={TRIP_MSG.loadFailed}
        hint={error}
        action={
          <button type="button" onClick={() => void load()} className={bigButton}>
            {MSG.tryAgain}
          </button>
        }
      />
    )
  }

  const requested = Number(search.get('day'))
  const day = details.days.some((d) => d.day_number === requested) ? requested : 1

  return (
    <div>
      <Header details={details} onEdit={() => setEditing(true)} />
      <PlanSheet
        tripId={details.trip.id}
        startDate={details.trip.start_date}
        days={details.days}
        day={day}
        canEdit={details.role !== 'viewer'}
        onDaysChange={(days) => setDetails((d) => (d ? { ...d, days } : d))}
        tabs={
          <DayTabs
            details={details}
            day={day}
            onDay={(n) => setSearch(n === 1 ? {} : { day: String(n) }, { replace: true })}
          />
        }
      />
      {editing && (
        <EditTripDialog
          trip={details.trip}
          onClose={() => setEditing(false)}
          onSaved={(trip) => {
            setDetails({ ...details, trip })
            setEditing(false)
          }}
        />
      )}
    </div>
  )
}
