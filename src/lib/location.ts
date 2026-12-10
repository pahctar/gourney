// The device's position, for "Current location" and the ⌖ button.
// Safari only allows this on https:// (or localhost); elsewhere it reports
// "permission denied", which we show as "Location is off for this site".

import type { LatLon } from './places'

export type LocationError = 'off' | 'failed'

export function getCurrentPosition(timeoutMs = 10_000): Promise<LatLon> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator) || !window.isSecureContext) {
      reject('off' satisfies LocationError)
      return
    }
    // Belt and braces: some browsers never call back if the prompt is ignored.
    const timer = setTimeout(() => reject('failed' satisfies LocationError), timeoutMs + 2000)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        clearTimeout(timer)
        resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude })
      },
      (err) => {
        clearTimeout(timer)
        reject((err.code === err.PERMISSION_DENIED ? 'off' : 'failed') satisfies LocationError)
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 },
    )
  })
}

/** Only if the user already allowed location: no permission prompt. */
export async function getPositionIfAllowed(): Promise<LatLon | null> {
  try {
    if (!navigator.permissions?.query) return null
    const status = await navigator.permissions.query({ name: 'geolocation' as PermissionName })
    if (status.state !== 'granted') return null
    return await getCurrentPosition(6000)
  } catch {
    return null
  }
}
