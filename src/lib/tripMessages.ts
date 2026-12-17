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
} as const
