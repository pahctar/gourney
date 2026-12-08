import type { CSSProperties, ReactNode } from 'react'
import groupPerson from '../../assets/gourney/raster/feature-group-person@3x.png'
import groupPencil from '../../assets/gourney/raster/feature-group-pencil@3x.png'
import pin from '../../assets/gourney/raster/feature-pin@3x.png'
import pinX from '../../assets/gourney/raster/feature-pin-x@3x.png'

/*
 * The three Sign-up feature cards from the Gourney frames (327×164, 41px
 * corners). Positions inside each card come from Figma; on wide screens the
 * cards are slightly rotated and overlap, on small screens they stack.
 */

type Variant = 'available' | 'plan' | 'group'

// Radial background: Figma's ellipse is 200×100 around the card centre.
// Light: "Available" fill at 80%; "Plan" and "Group" whole card at 80%.
const BG: Record<Variant, { light: string; dark: string; lightCardOpacity: string }> = {
  available: {
    light: 'radial-gradient(200px 100px at 50% 50%, rgba(190,193,135,0.8) 0%, rgba(221,222,193,0.8) 50%, rgba(251,251,251,0.8) 100%)',
    dark: 'radial-gradient(200px 100px at 50% 50%, #747659 0%, #102329 100%)',
    lightCardOpacity: '',
  },
  plan: {
    light: 'radial-gradient(200px 100px at 50% 50%, #F2E2A4 0%, #F7EFD0 50%, #FBFBFB 100%)',
    dark: 'radial-gradient(200px 100px at 50% 50%, #4A6E62 0%, #102329 100%)',
    lightCardOpacity: 'opacity-80 dark:opacity-100',
  },
  group: {
    light: 'radial-gradient(200px 100px at 50% 50%, #C7E0D9 0%, #FBFBFB 100%)',
    dark: 'radial-gradient(200px 100px at 50% 50%, #756A81 0%, #102329 100%)',
    lightCardOpacity: 'opacity-80 dark:opacity-100',
  },
}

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
      className={`relative h-[163.73px] w-full max-w-[327.47px] list-none overflow-hidden rounded-[40.93px] border-[1.82px] border-whiteout shadow-[1.64px_1.64px_12.28px_6.55px_rgba(0,0,0,0.03)] dark:border-ulthuan/10 ${bg.lightCardOpacity}`}
      style={style}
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

export function FeatureCards({ layout }: { layout: 'scattered' | 'stacked' }) {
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
