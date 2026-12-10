// User-facing messages for trips (approved draft text).
import { MSG } from './messages'

export const TRIP_MSG = {
  nameRequired: 'Trip name is required.',
  destinationRequired: 'Destination is required.',
  dateIncomplete: 'Enter a full date.',
  dateInvalid: 'Enter a real date.',
  dateOrder: "The last day can't be before the first day.",
  tooLong: 'Trips can be up to 30 days.',
  photoInvalid: MSG.photoInvalid,
  photoUpload: MSG.photoUpload,
  notFound: "We couldn't find this trip.",
  notFoundHint: 'It may have been deleted, or you may not be on it.',
  loadFailed: "Couldn't load this trip.",
  locationOff: 'Location is off for this site. Allow it in Safari settings, or search instead.',
  locationFailed: "Couldn't find your location. Try again, or search instead.",
  mapFailed: "Couldn't load the map. Check your connection.",
} as const

/** Shown when place search finds nothing: the typed text is kept. */
export function noPlacesMessage(query: string): string {
  return `No places found. We'll use "${query.trim()}" as typed.`
}

/** Shown when place search can't be reached: the typed text is kept. */
export function searchDownMessage(query: string): string {
  return `Couldn't reach place search. We'll use "${query.trim()}" as typed.`
}
