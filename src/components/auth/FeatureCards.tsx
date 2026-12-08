import type { CSSProperties, ReactNode } from 'react'
import groupPerson from '../../assets/gourney/raster/feature-group-person@3x.png'
import groupPencil from '../../assets/gourney/raster/feature-group-pencil@3x.png'
import pin from '../../assets/gourney/raster/feature-pin@3x.png'
import pinX from '../../assets/gourney/raster/feature-pin-x@3x.png'

/*
 * The three Sign-up feature cards from the Gourney frames (327×164, 41px
 * corners). Positions inside each card come from Figma. See FeatureCards for
 * the layout at each window size.
 */

type Variant = 'available' | 'plan' | 'group'

// Radial background: Figma's ellipse is 200×100 around the centre of a
// 327×164 card (≈61% of each side). `size` keeps that ratio on other shapes.
// Light: "Available" fill at 80%; "Plan" and "Group" whole card at 80%.
const STOPS: Record<Variant, { light: string; dark: string; lightCardOpacity: string }> = {
  available: {
    light: 'rgba(190,193,135,0.8) 0%, rgba(221,222,193,0.8) 50%, rgba(251,251,251,0.8) 100%',
    dark: '#747659 0%, #102329 100%',
    lightCardOpacity: '',
  },
  plan: {
    light: '#F2E2A4 0%, #F7EFD0 50%, #FBFBFB 100%',
    dark: '#4A6E62 0%, #102329 100%',
    lightCardOpacity: 'opacity-80 dark:opacity-100',
  },
  group: {
    light: '#C7E0D9 0%, #FBFBFB 100%',
    dark: '#756A81 0%, #102329 100%',
    lightCardOpacity: 'opacity-80 dark:opacity-100',
  },
}
const gradient = (stops: string, size: string) => `radial-gradient(${size} at 50% 50%, ${stops})`
const BG = Object.fromEntries(
  (Object.keys(STOPS) as Variant[]).map((v) => [
    v,
    { light: gradient(STOPS[v].light, '200px 100px'), dark: gradient(STOPS[v].dark, '200px 100px'), lightCardOpacity: STOPS[v].lightCardOpacity },
  ]),
) as Record<Variant, { light: string; dark: string; lightCardOpacity: string }>

/** Each card floats on its own rhythm so they never move in step. Off with "Reduce motion". */
const FLOAT: Record<Variant, CSSProperties> = {
  available: { animationDuration: '9s', animationDelay: '0s' },
  plan: { animationDuration: '11s', animationDelay: '-3.5s' },
  group: { animationDuration: '10s', animationDelay: '-6.5s' },
}
const floatClass = 'motion-safe:animate-float will-change-[translate]'

function Card({
  variant,
  title,
  subtitle,
  icon,
  style,
  compact,
}: {
  variant: Variant
  title: [string, string]
  subtitle: string
  icon: ReactNode
  style?: CSSProperties
  /** Stacked layout: on phones narrower than 360px the text is scaled down to fit. */
  compact?: boolean
}) {
  const bg = BG[variant]
  const titleCls = compact
    ? 'left-[124px] top-[34px] text-[25px] min-[360px]:left-[139.2px] min-[360px]:top-[32.7px] min-[360px]:text-[28.65px]'
    : 'left-[139.2px] top-[32.7px] text-[28.65px]'
  const subCls = compact ? 'left-[28px] text-[14.5px] min-[360px]:left-[36.4px] min-[360px]:text-[16.37px]' : 'left-[36.4px] text-[16.37px]'
  return (
    <li
      className={`relative h-[163.73px] w-full max-w-[327.47px] list-none overflow-hidden rounded-[40.93px] border-[1.82px] border-whiteout shadow-[1.64px_1.64px_12.28px_6.55px_rgba(0,0,0,0.03)] dark:border-ulthuan/10 ${bg.lightCardOpacity} ${floatClass}`}
      style={{ ...FLOAT[variant], ...style }}
    >
      {/* Two backgrounds so light/dark follow prefers-color-scheme without JS. */}
      <div aria-hidden className="absolute inset-0 dark:hidden" style={{ backgroundImage: bg.light }} />
      <div aria-hidden className="absolute inset-0 hidden dark:block" style={{ backgroundImage: bg.dark }} />

      {/* Icon tile: 81.87px, 16.37px corners */}
      <div
        aria-hidden
        className="absolute left-[32.7px] top-[23.7px] size-[81.87px] rounded-[16.37px] bg-whiteout shadow-[0px_4.09px_12.28px_0px_rgba(0,0,0,0.05)] dark:bg-feather"
      >
        {icon}
      </div>

      <h2 className={`absolute ${titleCls} font-display font-bold leading-[normal] text-nordic dark:text-whiteout`}>
        {title[0]}
        <br />
        {title[1]}
      </h2>
      <p className={`absolute ${subCls} top-[120px] whitespace-nowrap font-display font-medium leading-[normal] text-nordic dark:text-whiteout`}>
        {subtitle}
      </p>
    </li>
  )
}

/** Available Day icon: three bars (Figma draws them in code, not as an image). */
function BarsIcon() {
  const shadow = (inner: string) => ({
    boxShadow: `0px 3.28px 3.28px 0px rgba(0,0,0,0.15), inset 2.46px 2.46px 10.48px -4.09px ${inner}`,
  })
  return (
    <div className="absolute inset-0 flex items-end justify-center gap-[4.1px] pb-[18.65px]">
      <span className="block h-[32.75px] w-[14.74px] rounded-[6.55px] bg-gradient-to-b from-sugar to-mushroom" style={shadow('#F6F2F1')} />
      <span className="block h-[45.03px] w-[20.47px] rounded-[9px] bg-gradient-to-b from-ulthuan to-teal" style={shadow('#C7E0D9')} />
      <span className="block h-[27.84px] w-[9.82px] rounded-[4.09px] bg-gradient-to-b from-salmon to-crimson" style={shadow('#F6F2F1')} />
    </div>
  )
}

function PinIcon() {
  return (
    <>
      <img src={pin} alt="" width={35.2} height={49.34} className="absolute left-[17.3px] top-[16.4px] h-[49.34px] w-[35.2px]" />
      <img src={pinX} alt="" width={30.76} height={30.76} className="absolute left-[35.5px] top-[42.8px] size-[30.76px]" />
    </>
  )
}

function GroupIcon() {
  return (
    <>
      <img src={groupPerson} alt="" width={45.48} height={50.03} className="absolute left-[20.9px] top-[20.9px] h-[50.03px] w-[45.48px]" />
      <img
        src={groupPencil}
        alt=""
        width={16.89}
        height={39.3}
        className="absolute left-[15px] top-[19.1px] h-[39.3px] w-[16.89px] -rotate-[17.72deg]"
      />
    </>
  )
}

const CARDS = {
  available: { title: ['Available', 'Day'] as [string, string], subtitle: 'See who’s free, pick the dates', icon: <BarsIcon /> },
  plan: { title: ['Plan Every', 'Stops'] as [string, string], subtitle: 'Add places, set stay times', icon: <PinIcon /> },
  group: { title: ['Go as a', 'Group'] as [string, string], subtitle: 'Invite friends to trip or go solo', icon: <GroupIcon /> },
}

/**
 * Vertical version of a feature card (190×236) for medium windows, where the
 * cards sit beside or under the form instead of the wide Figma layout.
 * Same colours, icon tile and text; content centred.
 */
function VerticalCard({ variant, style }: { variant: Variant; style?: CSSProperties }) {
  const { title, subtitle, icon } = CARDS[variant]
  const stops = STOPS[variant]
  const size = '116px 144px' // 61% of 190×236, like the Figma ellipse
  return (
    <li
      className={`relative h-[236px] w-[190px] shrink-0 list-none overflow-hidden rounded-[34px] border-[1.82px] border-whiteout shadow-[1.64px_1.64px_12.28px_6.55px_rgba(0,0,0,0.03)] dark:border-ulthuan/10 ${stops.lightCardOpacity} ${floatClass}`}
      style={{ ...FLOAT[variant], ...style }}
    >
      <div aria-hidden className="absolute inset-0 dark:hidden" style={{ backgroundImage: gradient(stops.light, size) }} />
      <div aria-hidden className="absolute inset-0 hidden dark:block" style={{ backgroundImage: gradient(stops.dark, size) }} />
      <div className="relative flex h-full flex-col items-center px-3 pt-[22px] text-center">
        <div
          aria-hidden
          className="relative size-[81.87px] shrink-0 rounded-[16.37px] bg-whiteout shadow-[0px_4.09px_12.28px_0px_rgba(0,0,0,0.05)] dark:bg-feather"
        >
          {icon}
        </div>
        <h2 className="mt-[14px] font-display text-[23px] font-bold leading-[26px] text-nordic dark:text-whiteout">
          {title[0]}
          <br />
          {title[1]}
        </h2>
        <p className="mt-2 font-display text-[13.5px] font-medium leading-[17px] text-nordic [text-wrap:balance] dark:text-whiteout">{subtitle}</p>
      </div>
    </li>
  )
}

export type FeatureLayout = 'scattered' | 'stacked' | 'side-left' | 'side-right' | 'row'

/**
 * - scattered: wide screens, Figma positions (Available, Group, then Plan on top).
 * - side-left / side-right: medium windows, vertical cards beside the form
 *   (left: Available top, Group bottom; right: Plan in the middle).
 * - row: narrower windows, three vertical cards in a row under the form.
 * - stacked: phones, the horizontal cards one under another.
 */
export function FeatureCards({ layout }: { layout: FeatureLayout }) {
  if (layout === 'side-left') {
    return (
      <ul className="flex h-full flex-col justify-between py-6" aria-label="What you can do with gourney">
        <VerticalCard variant="available" style={{ transform: 'rotate(-3deg)' }} />
        <VerticalCard variant="group" style={{ transform: 'rotate(2.5deg) translateX(14px)' }} />
      </ul>
    )
  }
  if (layout === 'side-right') {
    return (
      <ul className="flex h-full flex-col justify-center pt-24" aria-label="More of what you can do with gourney">
        <VerticalCard variant="plan" style={{ transform: 'rotate(3deg)' }} />
      </ul>
    )
  }
  if (layout === 'row') {
    return (
      <ul className="flex justify-center gap-4" aria-label="What you can do with gourney">
        <VerticalCard variant="available" style={{ transform: 'rotate(-2deg)' }} />
        <VerticalCard variant="plan" style={{ transform: 'rotate(1.5deg) translateY(10px)' }} />
        <VerticalCard variant="group" style={{ transform: 'rotate(-1deg)' }} />
      </ul>
    )
  }
  if (layout === 'stacked') {
    return (
      <ul className="flex flex-col items-center gap-4" aria-label="What you can do with gourney">
        <Card compact variant="available" {...CARDS.available} />
        <Card compact variant="plan" {...CARDS.plan} />
        <Card compact variant="group" {...CARDS.group} />
      </ul>
    )
  }

  // Wide screens: card centres in the 1440 frame, relative to the column origin (148, 193).
  // Available (312.6, 485.6) +0.61°, Plan (601.9, 604.8) −1.91°, Group (395.4, 750.3) +3.86°.
  // Paint order from Figma: Available, Group, then Plan on top.
  const at = (cx: number, cy: number, deg: number): CSSProperties => ({
    position: 'absolute',
    left: cx - 148 - 163.73,
    top: cy - 193 - 81.87,
    transform: `rotate(${deg}deg)`,
  })
  return (
    <ul aria-label="What you can do with gourney">
      <Card variant="available" {...CARDS.available} style={at(312.6, 485.6, 0.61)} />
      <Card variant="group" {...CARDS.group} style={at(395.4, 750.3, 3.86)} />
      <Card variant="plan" {...CARDS.plan} style={at(601.9, 604.8, -1.91)} />
    </ul>
  )
}
