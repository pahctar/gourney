import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { useProfile } from '../../lib/profile'
import { NAV, type NavItem } from './nav'
import bgLight from '../../assets/gourney/home-bg-light.jpg'
import bgDark from '../../assets/gourney/home-bg-dark.jpg'
import logoForLight from '../../assets/gourney/raster/topbar-logo-light-theme@3x.png'
import logoForDark from '../../assets/gourney/raster/topbar-logo-dark-theme@3x.png'
import avatarLight from '../../assets/gourney/raster/topbar-avatar-light@3x.png'
import avatarDark from '../../assets/gourney/raster/topbar-avatar-dark@3x.png'
import bellLight from '../../assets/gourney/topbar-bell-light.svg'
import bellDark from '../../assets/gourney/topbar-bell-dark.svg'
import createButton from '../../assets/gourney/raster/nav-create@3x.png'

/** Light/dark pair of the same image; only one is displayed. */
export function Themed({ light, dark, alt = '', className = '', style }: { light: string; dark: string; alt?: string; className?: string; style?: CSSProperties }) {
  return (
    <>
      <img src={light} alt={alt} aria-hidden={alt ? undefined : true} className={`dark:hidden ${className}`} style={style} />
      <img src={dark} alt={alt} aria-hidden={alt ? undefined : true} className={`hidden dark:block ${className}`} style={style} />
    </>
  )
}

/** The signed-in user's avatar, or the Figma default figure. */
export function UserAvatar({ size, className = '' }: { size: number; className?: string }) {
  const { profile } = useProfile()
  const box = { width: size, height: size }
  if (profile?.avatar_url) {
    return <img src={profile.avatar_url} alt="" style={box} className={`shrink-0 rounded-full object-cover ${className}`} />
  }
  return (
    <span className={`relative block shrink-0 ${className}`} style={box}>
      <Themed light={avatarLight} dark={avatarDark} className="absolute inset-0 h-full w-full" />
    </span>
  )
}

/** Avatar + name; opens a small menu (Log out; on phones also Message and Setting). */
function AccountMenu() {
  const { signOut } = useAuth()
  const { profile } = useProfile()
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const item =
    'block w-full rounded-[10px] px-3 py-2 text-left text-[14px] font-medium text-nordic hover:bg-frog/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-frog dark:text-whiteout'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-[15px] rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-frog"
      >
        <UserAvatar size={35} />
        <span className="hidden max-w-[160px] truncate text-[17px] font-bold text-nordic sm:block dark:text-whiteout">
          {profile?.display_name}
        </span>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-48 rounded-[15px] border-2 border-frog/15 bg-whiteout p-2 shadow-panel dark:border-ulthuan/10 dark:bg-feather dark:shadow-panel-dark"
        >
          <Link role="menuitem" to={NAV.message.to} className={`${item} md:hidden`} onClick={() => setOpen(false)}>
            {NAV.message.label}
          </Link>
          <Link role="menuitem" to={NAV.setting.to} className={`${item} md:hidden`} onClick={() => setOpen(false)}>
            {NAV.setting.label}
          </Link>
          <button
            role="menuitem"
            type="button"
            disabled={signingOut}
            className={item}
            onClick={async () => {
              setSigningOut(true)
              try {
                await signOut()
              } finally {
                setSigningOut(false)
              }
            }}
          >
            {signingOut ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      )}
    </div>
  )
}

/** Figma "Top Bar": 72px, logo left, bell + avatar + name right. */
function TopBar() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-[72px] items-center justify-between bg-whiteout pl-5 pr-4 shadow-[0px_4px_15px_0px_rgba(0,51,68,0.1)] supports-[padding:max(0px)]:pt-[env(safe-area-inset-top)] md:pl-[50px] md:pr-[30px] dark:bg-feather dark:shadow-[0px_4px_15px_0px_rgba(199,224,217,0.05)]">
      <Link to="/home" aria-label="Gourney home" className="rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-frog">
        {/* "Gourney Logo [Dark]" on light pages, "[Light]" on dark (product owner). */}
        <Themed light={logoForLight} dark={logoForDark} className="h-[31px] w-10" />
      </Link>
      <div className="flex items-center gap-5">
        <Link
          to="/notifications"
          aria-label="Notifications"
          className="rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-frog"
        >
          <Themed light={bellLight} dark={bellDark} className="h-[31px] w-[29px]" />
        </Link>
        <AccountMenu />
      </div>
    </header>
  )
}

/** One 74×73 rail item: Figma icon position, 13px bold label, tinted when active. */
function RailItem({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/home'}
      className={({ isActive }) =>
        `relative block h-[73px] w-[74px] rounded-[10px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-frog ${
          isActive ? 'bg-[#91A673]/20' : 'hover:bg-[#91A673]/10'
        }`
      }
    >
      <Themed light={item.light} dark={item.dark} className="absolute" style={item.icon} />
      <span className="absolute inset-x-0 top-[52px] text-center text-[13px] font-bold text-nordic dark:text-whiteout">{item.label}</span>
    </NavLink>
  )
}

/** Figma "Side Bar" (left): 100px rail, 20px corners; Setting pinned to the bottom. */
function SideRail() {
  return (
    <nav
      aria-label="Main"
      className="fixed left-5 top-[88px] z-30 hidden h-[calc(100vh-108px)] w-[100px] flex-col items-center overflow-y-auto rounded-[20px] bg-whiteout pb-6 pt-6 shadow-panel md:flex dark:bg-feather dark:shadow-panel-dark"
    >
      <Link to="/trips/new" className="group flex flex-col items-center rounded-[10px] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog">
        {/* 64px artwork = 56px button + its drop shadow */}
        <img src={createButton} alt="" aria-hidden width={64} height={64} className="size-16 transition group-hover:brightness-105" />
        <span className="mt-0 text-[13px] font-bold text-nordic dark:text-whiteout">Create</span>
      </Link>
      <div className="mt-[24px] flex flex-col gap-6">
        <RailItem item={NAV.home} />
        <RailItem item={NAV.trips} />
        <RailItem item={NAV.available} />
        <RailItem item={NAV.history} />
        <RailItem item={NAV.message} />
      </div>
      <div className="mt-auto pt-6">
        <RailItem item={NAV.setting} />
      </div>
    </nav>
  )
}

/** Phones: bottom tab bar with Home, Trips, Create, Available, History. */
function BottomBar() {
  const tab = (item: NavItem) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.to === '/home'}
      className={({ isActive }) =>
        `flex flex-1 flex-col items-center gap-1 rounded-[10px] py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-frog ${
          isActive ? 'bg-[#91A673]/20' : ''
        }`
      }
    >
      <Themed light={item.light} dark={item.dark} className="h-6 w-auto" />
      <span className="text-[11px] font-bold text-nordic dark:text-whiteout">{item.label}</span>
    </NavLink>
  )
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 flex items-end gap-1 bg-whiteout px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 shadow-[0px_-4px_15px_0px_rgba(0,51,68,0.1)] md:hidden dark:bg-feather dark:shadow-[0px_-4px_15px_0px_rgba(199,224,217,0.05)]"
    >
      {tab(NAV.home)}
      {tab(NAV.trips)}
      <Link to="/trips/new" className="flex flex-1 flex-col items-center gap-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-frog">
        <img src={createButton} alt="" aria-hidden width={48} height={48} className="-mt-5 -mb-1.5 size-12" />
        <span className="text-[11px] font-bold text-nordic dark:text-whiteout">Create</span>
      </Link>
      {tab(NAV.available)}
      {tab(NAV.history)}
    </nav>
  )
}

/**
 * Shell for every signed-in page after Create profile: the looping "Home BG"
 * (repeats vertically as the page scrolls), top bar, and navigation.
 * The background is at least 1440px wide (Figma frame) and centred.
 */
export function AppLayout({ children }: { children?: ReactNode }) {
  const bg = { '--bg-light': `url(${bgLight})`, '--bg-dark': `url(${bgDark})` } as CSSProperties
  return (
    <div
      style={bg}
      className="min-h-screen bg-whiteout bg-[image:var(--bg-light)] bg-[length:max(100%,1440px)_auto] bg-top bg-repeat-y supports-[height:100dvh]:min-h-[100dvh] dark:bg-feather dark:bg-[image:var(--bg-dark)]"
    >
      <TopBar />
      <SideRail />
      <main className="px-4 pb-28 pt-[96px] md:pb-10 md:pl-[161px] md:pr-8 md:pt-[122px]">{children ?? <Outlet />}</main>
      <BottomBar />
    </div>
  )
}
