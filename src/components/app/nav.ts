import homeLight from '../../assets/gourney/nav-home-light.svg'
import homeDark from '../../assets/gourney/nav-home-dark.svg'
import tripsLight from '../../assets/gourney/nav-trips-light.svg'
import tripsDark from '../../assets/gourney/nav-trips-dark.svg'
import availableLight from '../../assets/gourney/nav-available-light.svg'
import availableDark from '../../assets/gourney/nav-available-dark.svg'
import historyLight from '../../assets/gourney/nav-history-light.svg'
import historyDark from '../../assets/gourney/nav-history-dark.svg'
import messageLight from '../../assets/gourney/nav-message-light.svg'
import messageDark from '../../assets/gourney/nav-message-dark.svg'
import settingLight from '../../assets/gourney/nav-setting-light.svg'
import settingDark from '../../assets/gourney/nav-setting-dark.svg'

export type NavItem = {
  to: string
  label: string
  light: string
  dark: string
  /** Icon box inside the 74×73 rail item (Figma "Component 1" variants). */
  icon: { left: number; top: number; width: number; height: number }
  /** Optical nudge of the icon in the left rail only, in px (label stays put). */
  railIconShiftX?: number
}

export const NAV: Record<'home' | 'trips' | 'available' | 'history' | 'message' | 'setting', NavItem> = {
  home: { to: '/home', label: 'Home', light: homeLight, dark: homeDark, icon: { left: 17, top: 7, width: 40, height: 37 } },
  trips: { to: '/trips', label: 'Trips', light: tripsLight, dark: tripsDark, icon: { left: 19, top: 10, width: 36, height: 33.95 } },
  available: { to: '/available', label: 'Available', light: availableLight, dark: availableDark, icon: { left: 18.5, top: 7, width: 37, height: 37 } },
  history: { to: '/history', label: 'History', light: historyLight, dark: historyDark, icon: { left: 17, top: 11, width: 35.88, height: 31.5 }, railIconShiftX: -2 },
  message: { to: '/messages', label: 'Message', light: messageLight, dark: messageDark, icon: { left: 18, top: 8, width: 38, height: 36 } },
  setting: { to: '/settings', label: 'Setting', light: settingLight, dark: settingDark, icon: { left: 19, top: 7, width: 35.79, height: 38.75 } },
}

/** Pages that exist only as "coming soon" for now, with the name shown in the heading. */
export const COMING_SOON: { path: string; name: string }[] = [
  { path: '/trips', name: 'Trips' },
  { path: '/available', name: 'Available' },
  { path: '/history', name: 'History' },
  { path: '/messages', name: 'Message' },
  { path: '/settings', name: 'Setting' },
  { path: '/notifications', name: 'Notifications' },
  { path: '/friends/add', name: 'Adding friends' },
  { path: '/invite', name: 'Inviting friends' },
  { path: '/find-places', name: 'Finding places from a link' },
]
