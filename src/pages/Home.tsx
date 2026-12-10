import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useProfile } from '../lib/profile'
import { greetingFor, nextSevenDays } from '../lib/dates'
import { Themed } from '../components/app/AppLayout'
import { listMyTrips, tripErrorMessage, type TripCardData } from '../lib/trips'
import { formatTripDates } from '../lib/tripDates'
import { MSG } from '../lib/messages'
import tripCoverLight from '../assets/gourney/raster/trip-cover-light@3x.png'
import tripCoverDark from '../assets/gourney/raster/trip-cover-dark@3x.png'
import baselineLight from '../assets/gourney/week-baseline-light.svg'
import baselineDark from '../assets/gourney/week-baseline-dark.svg'
import plusHLight from '../assets/gourney/plus-h-light.svg'
import plusHDark from '../assets/gourney/plus-h-dark.svg'
import plusVLight from '../assets/gourney/plus-v-light.svg'
import plusVDark from '../assets/gourney/plus-v-dark.svg'

/*
 * Sizes scale with the window (CSS clamp: min, preferred, max) instead of the
 * fixed 1440px Figma sizes, so Home reads well from phones to wide screens.
 * At 1440px the type is about 75% of the Figma frame (product owner: too big).
 */
const heading = 'font-display font-bold text-nordic dark:text-whiteout'
const describe = 'text-nordic/50 dark:text-whiteout/50'
const sectionTitle = `${heading} text-[clamp(22px,0.8vw+14px,28px)]`
const sectionGap = 'mt-[clamp(28px,3vw,48px)]'

/** Main green button (Figma "Start planning"): Kiss a Frog, 16px corners. */
const bigButton =
  'inline-flex h-12 items-center justify-center rounded-[16px] bg-frog px-7 text-[18px] font-medium text-whiteout transition hover:brightness-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog focus-visible:ring-offset-2 dark:text-nordic'

/** "This week": today first, then the next six days. Availability isn't built yet, so every day is "not set". */
function ThisWeek({ today }: { today: Date }) {
  const week = nextSevenDays(today)
  return (
    <section aria-labelledby="this-week">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-1">
        <h2 id="this-week" className={`${heading} text-[22px]`}>
          This week
        </h2>
        <span className={`rounded-[8px] bg-darkside/15 px-2 py-[2px] text-[12px] ${describe} dark:bg-ulthuan/10`}>Your available date</span>
      </div>
      <ol className="mt-4 flex justify-between gap-1.5 px-1.5">
        {week.map((d) => (
          <li
            key={d.date.toISOString()}
            aria-label={`${d.date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}${d.isToday ? ', today' : ''}: not set`}
            className={`relative h-16 max-w-10 flex-1 rounded-t-full border-2 border-b-0 bg-whiteout dark:bg-feather ${
              d.isToday ? 'border-frog' : 'border-frog/15 dark:border-ulthuan/10'
            }`}
          >
            {d.isToday && (
              <span aria-hidden className="absolute inset-x-0 top-[6px] flex flex-col items-center text-[11px] font-bold leading-[10.5px] text-frog">
                {'TODAY'.split('').map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </span>
            )}
          </li>
        ))}
      </ol>
      <Themed light={baselineLight} dark={baselineDark} className="h-[3px] w-full" />
      <div aria-hidden className="mt-1.5 flex justify-between gap-1.5 px-1.5">
        {week.map((d) => (
          <span key={d.date.toISOString()} className={`max-w-10 flex-1 text-center text-[11px] leading-[13px] ${describe}`}>
            {d.label}
          </span>
        ))}
      </div>
    </section>
  )
}

/** "Friends": nobody yet (friends come in a later step), then "Add friend". */
function Friends() {
  return (
    <section aria-labelledby="friends" className="mt-6">
      <h2 id="friends" className={`${heading} pl-1 text-[22px]`}>
        Friends
      </h2>
      <p
        className={`mt-3 flex min-h-[60px] flex-col items-center justify-center rounded-[14px] border-2 border-frog/15 bg-whiteout px-4 py-3 text-center text-[13px] ${describe} dark:border-ulthuan/10 dark:bg-feather`}
      >
        <span>No friends yet</span>
        <span>Add a friend to see when they’re free</span>
      </p>
      <Link
        to="/friends/add"
        className="relative mt-3 flex h-12 items-center justify-center rounded-[14px] bg-frog text-[18px] font-medium text-whiteout transition hover:brightness-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog focus-visible:ring-offset-2 dark:text-nordic"
      >
        {/* Figma "+" (two strokes), scaled down */}
        <span aria-hidden className="absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2">
          <Themed light={plusHLight} dark={plusHDark} className="absolute left-0 top-[6.5px] h-[3px] w-4" />
          <Themed light={plusVLight} dark={plusVDark} className="absolute left-0 top-[6.5px] h-[3px] w-4 rotate-90" />
        </span>
        Add friend
      </Link>
    </section>
  )
}

/** No trips yet: a card in the trip-card shape with the Figma cover artwork. */
function EmptyTripCard() {
  return (
    <Link to="/trips/new" className={cardClass}>
      <Themed light={tripCoverLight} dark={tripCoverDark} className="aspect-[256/160] w-full object-cover" />
      {/* Text block centred vertically in the area below the cover. */}
      <div className="flex h-[72px] flex-col justify-center px-4">
        <p className="relative -top-px text-[18px] font-bold leading-[22px] text-nordic dark:text-whiteout">No trip yet</p>
        <p className={`mt-1 text-[14px] leading-[17px] ${describe}`}>Start planning your first one!</p>
      </div>
    </Link>
  )
}

const cardClass =
  'block w-full max-w-[220px] overflow-hidden rounded-[16px] bg-whiteout shadow-panel transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-frog dark:bg-feather dark:shadow-panel-dark'

/** One trip (Figma "Trip Card"): cover, dates, name and a "+N" bubble for the other travellers. */
function TripCard({ trip }: { trip: TripCardData }) {
  const others = trip.travelers - 1
  return (
    <Link to={`/trips/${trip.id}`} className={cardClass}>
      {trip.cover_url ? (
        <img src={trip.cover_url} alt="" className="aspect-[256/160] w-full object-cover" />
      ) : (
        <Themed light={tripCoverLight} dark={tripCoverDark} className="aspect-[256/160] w-full object-cover" />
      )}
      <div className="flex h-[72px] flex-col justify-center px-4">
        <p className={`truncate text-[13px] font-medium leading-[16px] ${describe}`}>{formatTripDates(trip.start_date, trip.end_date)}</p>
        <div className="mt-1 flex items-center gap-2">
          <p className="min-w-0 flex-1 truncate text-[18px] font-bold leading-[22px] text-nordic dark:text-whiteout">{trip.name}</p>
          {others > 0 && (
            <span
              aria-label={`${trip.travelers} travelers`}
              className="flex size-[21px] shrink-0 items-center justify-center rounded-full bg-darkside text-[11px] font-medium text-ulthuan dark:bg-ulthuan dark:text-darkside"
            >
              +{others}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}

/** "Your trips": real trips, or the empty card when there are none. */
function YourTrips() {
  const [trips, setTrips] = useState<TripCardData[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      setTrips(await listMyTrips())
    } catch (err) {
      setError(tripErrorMessage(err))
      setTrips([])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  if (trips === null) {
    return <div aria-label="Loading your trips" className={`${cardClass} h-[209px] animate-pulse`} />
  }
  if (error) {
    return (
      <p className={`text-[14px] ${describe}`}>
        Couldn’t load your trips. {error}{' '}
        <button type="button" onClick={() => void load()} className="font-bold underline">
          {MSG.tryAgain}
        </button>
      </p>
    )
  }
  if (trips.length === 0) return <EmptyTripCard />
  return (
    <>
      {trips.map((t) => (
        <TripCard key={t.id} trip={t} />
      ))}
    </>
  )
}

export default function Home() {
  const { profile } = useProfile()
  const now = new Date()

  return (
    <div className="min-[900px]:mr-[304px] xl:mr-[364px]">
      <h1 className={`${heading} break-words text-[clamp(28px,1.6vw+16px,40px)] leading-[1.15]`}>
        {greetingFor(now)},{' '}
        <span className="bg-gradient-to-b from-tealkiss to-darkside bg-clip-text text-transparent dark:from-whiteout dark:to-frog">
          {profile?.display_name}
        </span>
      </h1>
      <p className={`mt-2 pl-0.5 font-display text-[clamp(16px,0.5vw+12px,20px)] font-bold ${describe}`}>Ready to plan your journey?</p>

      <h2 className={`${sectionTitle} ${sectionGap}`}>Create a trip</h2>
      <Link to="/trips/new" className={`${bigButton} mt-3`}>
        Start planning
      </Link>

      <div className={`${sectionGap} flex items-end justify-between gap-4`}>
        <h2 className={sectionTitle}>Your trips</h2>
        <Link
          to="/trips"
          className={`rounded font-display text-[15px] font-bold no-underline hover:underline focus-visible:underline ${describe} focus:outline-none focus-visible:ring-2 focus-visible:ring-frog`}
        >
          See all
        </Link>
      </div>
      <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(180px,220px))] gap-5">
        <YourTrips />
      </div>

      {/* Figma right "Side Bar": pinned on the right from 900px (300px wide, 360px from 1280px); hidden when the window is too narrow to fit it (product owner). */}
      <aside
        aria-label="This week and friends"
        className="fixed right-3 top-[68px] hidden h-[calc(100vh-80px)] w-[300px] overflow-y-auto rounded-[16px] bg-whiteout px-5 pb-5 pt-6 shadow-panel min-[900px]:block xl:w-[360px] dark:bg-feather dark:shadow-panel-dark"
      >
        <ThisWeek today={now} />
        <Friends />
      </aside>
    </div>
  )
}
