import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Modal } from '../app/Modal'
import { Themed } from '../app/AppLayout'
import { FieldMessage, TextField, ThemedIcon } from '../auth/Fields'
import { FormError } from '../auth/Buttons'
import { dialogButton } from './CreateTripDialog'
import { TripCover } from './TripCover'
import {
  coverPathFromUrl,
  isAcceptableCover,
  removeTripCover,
  tripErrorMessage,
  updateTrip,
  uploadTripCover,
  type Trip,
} from '../../lib/trips'
import { AVATAR_TYPES } from '../../lib/avatar'
import { TRIP_MSG } from '../../lib/tripMessages'
import badgeLight from '../../assets/gourney/raster/avatar-badge-light@3x.png'
import badgeDark from '../../assets/gourney/raster/avatar-badge-dark@3x.png'
import badgePencilLight from '../../assets/gourney/icon-pencil-light.svg'
import badgePencilDark from '../../assets/gourney/icon-pencil-dark.svg'
import pencilLight from '../../assets/gourney/plan-field-pencil-light.svg'
import pencilDark from '../../assets/gourney/plan-field-pencil-dark.svg'

/** ✎ on the Planning page: change the trip name and cover photo (owners and editors). */
export function EditTripDialog({ trip, onClose, onSaved }: { trip: Trip; onClose: () => void; onSaved: (trip: Trip) => void }) {
  const [name, setName] = useState(trip.name)
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string>()
  const [photoError, setPhotoError] = useState<string>()
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const photoMsgId = useId()

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!isAcceptableCover(file)) {
      setPhotoError(TRIP_MSG.photoInvalid)
      return
    }
    setPhotoError(undefined)
    setPhoto(file)
    setPreview(URL.createObjectURL(file))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    if (!name.trim()) {
      setNameError(TRIP_MSG.nameRequired)
      return
    }
    setNameError(undefined)
    setFormError(null)
    setBusy(true)
    let uploadedPath: string | null = null
    try {
      const changes: { name: string; cover_url?: string } = { name }
      if (photo) {
        try {
          const up = await uploadTripCover(trip.id, photo)
          uploadedPath = up.path
          changes.cover_url = up.url
        } catch {
          setPhotoError(TRIP_MSG.photoUpload)
          return
        }
      }
      const saved = await updateTrip(trip.id, changes)
      if (photo) void removeTripCover(coverPathFromUrl(trip.cover_url))
      onSaved(saved)
    } catch (err) {
      if (uploadedPath) void removeTripCover(uploadedPath)
      setFormError(tripErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const label = preview || trip.cover_url ? 'Change cover photo' : 'Add cover photo'

  return (
    <Modal title="Edit trip" onClose={onClose} busy={busy}>
      <form noValidate onSubmit={onSubmit} className="mt-6">
        <div className="relative">
          <TripCover url={preview ?? trip.cover_url} className="aspect-[185/120] w-full" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            aria-label={label}
            aria-describedby={photoError ? photoMsgId : undefined}
            className="absolute -bottom-2 -right-2 h-[43px] w-[43px] rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-frog disabled:cursor-not-allowed"
          >
            <Themed light={badgeLight} dark={badgeDark} className="absolute inset-0 size-[43px]" />
            <span className="absolute left-[14px] top-[11px]">
              <ThemedIcon icon={{ light: badgePencilLight, dark: badgePencilDark }} />
            </span>
          </button>
          <input ref={fileRef} type="file" accept={AVATAR_TYPES.join(',')} className="hidden" onChange={onPick} />
        </div>
        <FieldMessage id={photoMsgId} error={photoError} />
        <TextField
          className="mt-[18px]"
          label="Trip name"
          placeholder="trip name"
          icon={{ light: pencilLight, dark: pencilDark }}
          maxLength={60}
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={nameError}
          disabled={busy}
        />
        {formError && (
          <div className="mt-4">
            <FormError message={formError} />
          </div>
        )}
        <button type="submit" disabled={busy} className={dialogButton}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </form>
    </Modal>
  )
}
