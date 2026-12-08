import { Link } from 'react-router-dom'
import { useProfile } from '../lib/profile'
import { greetingFor, nextSevenDays } from '../lib/dates'
import { Themed } from '../components/app/AppLayout'
import tripCoverLight from '../assets/gourney/raster/trip-cover-light@3x.png'
import tripCoverDark from '../assets/gourney/raster/trip-cover-dark@3x.png'
import baselineLight from '../assets/gourney/week-baseline-light.svg'
import baselineDark from '../assets/gourney/week-baseline-dark.svg'
import plusHLight from '../assets/gourney/plus-h-light.svg'
import plusHDark from '../assets/gourney/plus-h-dark.svg'
import plusVLight from '../assets/gourney/plus-v-light.svg'
import plusVDark from '../assets/gourney/plus-v-dark.svg'

const heading = 'font-display font-bold text-nordic dark:text-whiteout'
const describe = 'text-nordic/50 dark:text-whiteout/50'

/** Big green button: Kiss a Frog, 18.4px corners, 22px Figtree Medium (Figma "Start planning"). */
const bigButton =
  'inline-flex h-14 items-center justify-center rounded-field bg-frog px-6 text-[22px] font-medium text-whiteout transition hover:brightness-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog focus-visible:ring-offset-2 dark:text-nordic'

/** "This week": today first, then the next six days. Availability isn't built yet, so every day is "not set". */
function ThisWeek({ today }: { today: Date }) {
  const week = nextSevenDays(today)
  return (
    <section aria-labelledby="this-week">
      <div className="flex items-center gap-5 pl-[10px]">
        <h2 id="this-week" className={`${heading} text-[26px]`}>
          This week
        </h2>
        <span className={`rounded-[8px] bg-darkside/15 px-2 py-[2px] text-[14px] ${describe} dark:bg-ulthuan/10`}>Your available date</span>
      </div>
      <ol className="mt-5 flex justify-between px-[11px]">
        {week.map((d) => (
          <li
            key={d.label}
            aria-label={`${d.date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}${d.isToday ? ', today' : ''}: not set`}
            className={`relative h-20 w-10 rounded-t-[20px] border-2 border-b-0 bg-whiteout dark:bg-feather ${
              d.isToday ? 'border-frog' : 'border-frog/15 dark:border-ulthuan/10'
            }`}
          >
            {d.isToday && (
              <span aria-hidden className="absolute inset-x-0 top-[7px] flex flex-col items-center text-[14px] font-bold leading-[13px] text-frog">
                {'TODAY'.split('').map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </span>
            )}
          </li>
        ))}
      </ol>
      <Themed light={baselineLight} dark={baselineDark} className="h-[3px] w-full" />
      <div aria-hidden className="mt-[7px] flex justify-between px-[11px]">
        {week.map((d) => (
          <span key={d.label} className={`w-10 text-center text-[13px] leading-[13px] ${describe}`}>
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
    <section aria-labelledby="friends" className="mt-5">
      <h2 id="friends" className={`${heading} pl-[10px] text-[26px]`}>
        Friends
      </h2>
      <p
        className={`mt-[15px] flex min-h-[69px] items-center justify-center rounded-[15px] border-2 border-frog/15 bg-whiteout px-4 py-3 text-center text-[14px] [text-wrap:balance] ${describe} dark:border-ulthuan/10 dark:bg-feather`}
      >
        No friends yet. Add a friend to see when they’re free.
      </p>
      <Link
        to="/friends/add"
        className="relative mt-[15px] flex h-14 items-center justify-center rounded-[15px] bg-frog text-[22px] font-medium text-whiteout transition hover:brightness-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog focus-visible:ring-offset-2 dark:text-nordic"
      >
        {/* Figma "+" is two 16px strokes, 34px from the left edge to its centre */}
        <span aria-hidden className="absolute left-[24px] top-1/2 h-[19px] w-[19px] -translate-y-1/2">
          <Themed light={plusHLight} dark={plusHDark} className="absolute left-0 top-[8px] h-[3px] w-[19px]" />
          <Themed light={plusVLight} dark={plusVDark} className="absolute left-0 top-[8px] h-[3px] w-[19px] rotate-90" />
        </span>
        Add friend
      </Link>
    </section>
  )
}

/** No trips yet: a card in the trip-card shape with the Figma cover artwork. */
function EmptyTripCard() {
  return (
    <Link
      to="/trips/new"
      className="block w-full max-w-[256px] overflow-hidden rounded-[18.5px] bg-whiteout shadow-panel transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-frog dark:bg-feather dark:shadow-panel-dark"
    >
      <Themed light={tripCoverLight} dark={tripCoverDark} className="h-[160px] w-full object-cover" />
      <div className="h-[100px] px-5 pt-[15px]">
        <p className="text-[24px] font-bold leading-[29px] text-nordic dark:text-whiteout">No trips yet.</p>
        <p className={`mt-1 text-[16px] ${describe}`}>Start planning your first one!</p>
      </div>
    </Link>
  )
}

export default function Home() {
  const { profile } = useProfile()
  const now = new Date()

  return (
    <div className="xl:mr-[408px]">
      <h1 className={`${heading} break-words text-[34px] leading-tight sm:text-[52px] sm:leading-[normal]`}>
        {greetingFor(now)},{' '}
        <span className="bg-gradient-to-b from-tealkiss to-darkside bg-clip-text text-transparent dark:from-whiteout dark:to-frog">
          {profile?.display_name}
        </span>
      </h1>
      <p className={`mt-[10px] pl-[3px] font-display text-[20px] font-bold sm:text-[26px] ${describe}`}>Ready to gourney?</p>

      <h2 className={`${heading} mt-12 text-[28px] sm:mt-[70px] sm:text-[36px]`}>Create a trip</h2>
      <Link to="/trips/new" className={`${bigButton} ml-[3px] mt-5 w-[200px] px-0`}>
        Start planning
      </Link>

      <div className="mt-12 flex items-end justify-between gap-4 sm:mt-[70px]">
        <h2 className={`${heading} text-[28px] sm:text-[36px]`}>Your trips</h2>
        <Link
          to="/trips"
          className={`-mb-px rounded font-display text-[18px] font-bold underline sm:mr-5 sm:text-[20px] ${describe} focus:outline-none focus-visible:ring-2 focus-visible:ring-frog`}
        >
          See all
        </Link>
      </div>
      <div className="mt-5 flex flex-wrap gap-6 sm:ml-[3px]">
        <EmptyTripCard />
      </div>

      {/* Figma right "Side Bar": pinned on wide screens, a card below the trips otherwise. */}
      <aside
        aria-label="This week and friends"
        className="mt-12 w-full max-w-[400px] rounded-[20px] bg-whiteout px-[25px] pb-[25px] pt-[30px] shadow-panel xl:fixed xl:right-3 xl:top-[68px] xl:mt-0 xl:h-[calc(100vh-80px)] xl:overflow-y-auto dark:bg-feather dark:shadow-panel-dark"
      >
        <ThisWeek today={now} />
        <Friends />
      </aside>
    </div>
  )
}
