import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Popover } from './Popover'
import { Highlight } from './TripFields'
import { StartPlacePicker, type StartPlace } from './StartPlacePicker'
import { useAuth } from '../../lib/auth'
import { loadRecentPlaces } from '../../lib/recentPlaces'
import { searchPlaces, type PlaceSuggestion } from '../../lib/places'
import { tripErrorMessage, type TripDay } from '../../lib/trips'
import { dayLabel } from '../../lib/tripDates'
import {
  addStop,
  deleteStop,
  formatClock,
  formatDuration,
  listStops,
  parseClock,
  positionBetween,
  scheduleDay,
  TRAVEL_LABELS,
  TRAVEL_MODES,
  updateDay,
  updateStop,
  type DayPatch,
  type Stop,
  type StopPatch,
  type TravelMode,
} from '../../lib/stops'

// ---------------------------------------------------------------------------
// Look

const PILL: Record<TravelMode, string> = {
  car: 'bg-ulthuan/70 text-darkside dark:bg-ulthuan/20 dark:text-ulthuan',
  taxi: 'bg-nordic/[0.07] text-nordic dark:bg-ulthuan/10 dark:text-whiteout',
  motorcycle: 'bg-lilac text-[#5B4A6E] dark:bg-lavender/25 dark:text-lilac',
  mrt_bts: 'bg-frog/40 text-tealkiss dark:bg-frog/25 dark:text-orchid',
  train: 'bg-frog/25 text-tealkiss dark:bg-frog/15 dark:text-orchid',
  bus: 'bg-nordic/[0.07] text-nordic dark:bg-ulthuan/10 dark:text-whiteout',
  boat: 'bg-sugar text-mushroom dark:bg-mushroom/30 dark:text-sugar',
  bicycle: 'bg-salmon text-crimson dark:bg-crimson/30 dark:text-salmon',
  walk: 'bg-nordic/[0.07] text-nordic dark:bg-ulthuan/10 dark:text-whiteout',
  plane: 'bg-nordic/[0.07] text-nordic dark:bg-ulthuan/10 dark:text-whiteout',
}

const muted = 'text-nordic/50 dark:text-whiteout/50'
const cellInput =
  'block w-full min-w-0 rounded-[8px] bg-transparent px-2 py-1.5 text-[15px] text-nordic placeholder:text-nordic/30 hover:bg-nordic/[0.04] focus:bg-whiteout focus:outline-none focus:ring-2 focus:ring-frog dark:text-whiteout dark:placeholder:text-ulthuan/30 dark:hover:bg-ulthuan/[0.05] dark:focus:bg-feather'
const iconBtn =
  'flex size-8 items-center justify-center rounded-full text-nordic/50 hover:bg-frog/20 hover:text-nordic focus:outline-none focus-visible:ring-2 focus-visible:ring-frog dark:text-whiteout/50 dark:hover:text-whiteout'
const menuItem =
  'flex w-full items-center rounded-[10px] px-3 py-2 text-left text-[14px] text-nordic hover:bg-frog/15 focus:bg-frog/15 focus:outline-none dark:text-whiteout'
const smallGreen =
  'flex h-9 items-center justify-center rounded-field bg-frog px-4 text-[14px] font-medium text-whiteout hover:brightness-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog focus-visible:ring-offset-2 dark:text-nordic dark:focus-visible:ring-offset-feather'

function Caret() {
  return (
    <svg width="8" height="6" viewBox="0 0 8 6" aria-hidden className="opacity-60">
      <path d="M0.5 0.5h7L4 5.5z" fill="currentColor" />
    </svg>
  )
}

function PencilIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="m10.5 2.5 3 3L6 13H3v-3l7.5-7.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden>
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10 6v4.2l2.8 1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function LinkIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M8.5 11.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5l-1 1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M11.5 8.5a3.5 3.5 0 0 0-5 0L4 11a3.5 3.5 0 0 0 5 5l1-1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export function TravelPill({ mode, caret = false }: { mode: TravelMode | null; caret?: boolean }) {
  if (!mode)
    return (
      <span className={`inline-flex h-[30px] items-center gap-2 rounded-full border border-dashed border-nordic/20 px-3 text-[14px] ${muted} dark:border-ulthuan/20`}>
        choose
        {caret && <Caret />}
      </span>
    )
  return (
    <span className={`inline-flex h-[30px] items-center gap-2 whitespace-nowrap rounded-full px-3 text-[14px] font-medium ${PILL[mode]}`}>
      {TRAVEL_LABELS[mode]}
      {caret && <Caret />}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Cells

/** Text that looks like plain sheet text and edits in place; saves on Enter / leaving the cell. */
function CellText({
  value,
  onCommit,
  label,
  placeholder,
  maxLength,
  numeric = false,
  align = 'left',
  autoFocus = false,
  inputRef,
  onKeyDown,
  onDraft,
}: {
  value: string
  onCommit: (v: string) => void
  label: string
  placeholder?: string
  maxLength: number
  numeric?: boolean
  align?: 'left' | 'right'
  autoFocus?: boolean
  inputRef?: React.RefObject<HTMLInputElement | null>
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => boolean
  onDraft?: (v: string) => void
}) {
  const [draft, setDraft] = useState(value)
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    if (!focused) setDraft(value)
  }, [value, focused])

  return (
    <input
      ref={inputRef}
      type="text"
      aria-label={label}
      placeholder={placeholder}
      maxLength={maxLength}
      inputMode={numeric ? 'numeric' : undefined}
      autoComplete="off"
      autoFocus={autoFocus}
      value={draft}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        const v = numeric ? e.target.value.replace(/\D/g, '').slice(0, 4) : e.target.value
        setDraft(v)
        onDraft?.(v)
      }}
      onBlur={() => {
        setFocused(false)
        if (draft !== value) onCommit(draft)
      }}
      onKeyDown={(e) => {
        if (onKeyDown?.(e)) return
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') {
          setDraft(value)
          setTimeout(() => (e.target as HTMLInputElement).blur())
        }
      }}
      className={`${cellInput} ${align === 'right' ? 'text-right' : ''}`}
    />
  )
}

/** Destination: in-place text with place suggestions while typing. */
function DestinationCell({ value, onCommit, autoFocus }: { value: string; onCommit: (v: string) => void; autoFocus: boolean }) {
  const ref = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PlaceSuggestion[]>([])
  const [active, setActive] = useState(-1)
  const listId = useId()

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([])
      return
    }
    const controller = new AbortController()
    const t = setTimeout(async () => {
      try {
        const found = await searchPlaces(query, 'any', { signal: controller.signal, limit: 6 })
        if (!controller.signal.aborted) {
          setResults(found)
          setActive(-1)
        }
      } catch {
        if (!controller.signal.aborted) setResults([])
      }
    }, 300)
    return () => {
      clearTimeout(t)
      controller.abort()
    }
  }, [query])

  function pick(s: PlaceSuggestion) {
    setQuery('')
    setResults([])
    onCommit(s.name)
    ref.current?.blur()
  }

  return (
    <>
      <CellText
        inputRef={ref}
        value={value}
        label="Destination"
        placeholder="Where to?"
        maxLength={120}
        autoFocus={autoFocus}
        onDraft={setQuery}
        onCommit={(v) => {
          setResults([])
          setQuery('')
          onCommit(v.trim())
        }}
        onKeyDown={(e) => {
          if (results.length === 0) return false
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((a) => (e.key === 'ArrowDown' ? (a + 1) % results.length : a <= 0 ? results.length - 1 : a - 1))
            return true
          }
          if (e.key === 'Enter' && active >= 0) {
            e.preventDefault()
            pick(results[active])
            return true
          }
          return false
        }}
      />
      {results.length > 0 && (
        <Popover anchor={ref} onClose={() => setResults([])} label="Destination suggestions" role="listbox" className="w-[300px] overflow-hidden py-1">
          <ul id={listId}>
            {results.map((s, i) => (
              <li
                key={s.id}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault()
                  pick(s)
                }}
                onMouseEnter={() => setActive(i)}
                className={`cursor-pointer px-3 py-2 ${i === active ? 'bg-frog/15' : ''}`}
              >
                <span className="block truncate text-[14px]">
                  <Highlight text={s.name} query={query} />
                </span>
                {s.detail && <span className={`block truncate text-[12px] ${muted}`}>{s.detail}</span>}
              </li>
            ))}
          </ul>
        </Popover>
      )}
    </>
  )
}

function TravelCell({ value, onPick }: { value: TravelMode | null; onPick: (m: TravelMode) => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const items = listRef.current?.querySelectorAll<HTMLElement>('[role=option]')
    const current = Math.max(0, value ? TRAVEL_MODES.indexOf(value) : 0)
    items?.[current]?.focus()
  }, [open, value])

  function onListKey(e: KeyboardEvent<HTMLUListElement>) {
    const items = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[role=option]') ?? [])
    const i = items.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus()
    }
  }

  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Travel by: ${value ? TRAVEL_LABELS[value] : 'not set'}`}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-frog ${open ? 'ring-2 ring-frog' : ''}`}
      >
        <TravelPill mode={value} caret />
      </button>
      {open && (
        <Popover anchor={ref} onClose={() => setOpen(false)} label="Travel by" role="listbox" className="w-[240px] p-2">
          <ul ref={listRef} onKeyDown={onListKey} className="space-y-0.5">
            {TRAVEL_MODES.map((m) => (
              <li
                key={m}
                role="option"
                tabIndex={-1}
                aria-selected={m === value}
                aria-label={TRAVEL_LABELS[m]}
                onClick={() => {
                  onPick(m)
                  setOpen(false)
                  ref.current?.focus()
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onPick(m)
                    setOpen(false)
                    ref.current?.focus()
                  }
                }}
                className={`cursor-pointer rounded-[10px] px-2 py-1.5 hover:bg-frog/15 focus:bg-frog/15 focus:outline-none ${m === value ? 'bg-frog/15' : ''}`}
              >
                <TravelPill mode={m} />
              </li>
            ))}
          </ul>
        </Popover>
      )}
    </>
  )
}

/** Small "HH:MM" pop-up used by the row time and the day's start time. */
function TimeEditor({
  anchor,
  label,
  value,
  onSave,
  onAuto,
  onClose,
}: {
  anchor: React.RefObject<HTMLElement | null>
  label: string
  value: string
  onSave: (hhmm: string) => void
  onAuto?: () => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(value)
  const id = useId()
  const valid = parseClock(draft) !== null
  return (
    <Popover anchor={anchor} onClose={onClose} label={`Change: ${label}`} className="w-[240px] p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid) return
          onSave(formatClock(parseClock(draft) as number))
          onClose()
        }}
      >
        <label htmlFor={id} className={`mb-1 block text-[12px] ${muted}`}>
          {label}
        </label>
        <input
          id={id}
          type="time"
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="block h-10 w-full rounded-field border-2 border-frog/15 bg-whiteout px-3 text-[15px] font-medium text-nordic focus:border-frog focus:outline-none dark:border-ulthuan/10 dark:bg-feather dark:text-whiteout [color-scheme:light] dark:[color-scheme:dark]"
        />
        <div className="mt-3 flex items-center gap-2">
          <button type="submit" disabled={!valid} className={`${smallGreen} flex-1 disabled:opacity-60`}>
            Save
          </button>
          {onAuto && (
            <button
              type="button"
              onClick={() => {
                onAuto()
                onClose()
              }}
              className="h-9 rounded-field px-3 text-[13px] text-nordic/70 hover:bg-nordic/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog dark:text-whiteout/70"
            >
              Automatic
            </button>
          )}
        </div>
      </form>
    </Popover>
  )
}

function TimeCell({
  leave,
  arrive,
  override,
  canEdit,
  onSet,
}: {
  leave: number
  arrive: number
  override: string | null
  canEdit: boolean
  onSet: (hhmm: string | null) => void
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const text = `${formatClock(leave)}–${formatClock(arrive)}`
  const tone = override ? 'text-nordic dark:text-whiteout' : muted
  if (!canEdit) return <span className={`text-[15px] tabular-nums ${tone}`}>{text}</span>
  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-label={`Time ${text}${override ? ' (start set by hand)' : ''}. Change start time`}
        onClick={() => setOpen(true)}
        className={`rounded-[8px] px-2 py-1.5 text-[15px] tabular-nums hover:bg-nordic/[0.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog dark:hover:bg-ulthuan/[0.05] ${tone}`}
      >
        {text}
        {override && <span className="ml-1 inline-block size-1.5 -translate-y-0.5 rounded-full bg-frog" aria-hidden />}
      </button>
      {open && (
        <TimeEditor
          anchor={ref}
          label="Leave at"
          value={formatClock(leave)}
          onSave={(t) => onSet(t)}
          onAuto={override ? () => onSet(null) : undefined}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

function RowMenu({
  index,
  count,
  days,
  dayNumber,
  startDate,
  onMove,
  onMoveToDay,
  onDelete,
}: {
  index: number
  count: number
  days: TripDay[]
  dayNumber: number
  startDate: string
  onMove: (delta: -1 | 1) => void
  onMoveToDay: (day: number) => void
  onDelete: () => void
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const run = (fn: () => void) => () => {
    setOpen(false)
    fn()
  }
  return (
    <>
      <button ref={ref} type="button" aria-label={`Stop ${index + 1} options`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={iconBtn}>
        <svg width="16" height="4" viewBox="0 0 16 4" aria-hidden>
          <circle cx="2" cy="2" r="1.6" fill="currentColor" />
          <circle cx="8" cy="2" r="1.6" fill="currentColor" />
          <circle cx="14" cy="2" r="1.6" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <Popover anchor={ref} onClose={() => setOpen(false)} label={`Stop ${index + 1} options`} role="menu" align="right" className="w-[220px] p-1.5">
          {index > 0 && (
            <button type="button" role="menuitem" autoFocus className={menuItem} onClick={run(() => onMove(-1))}>
              Move up
            </button>
          )}
          {index < count - 1 && (
            <button type="button" role="menuitem" autoFocus={index === 0} className={menuItem} onClick={run(() => onMove(1))}>
              Move down
            </button>
          )}
          {days
            .filter((d) => d.day_number !== dayNumber)
            .map((d) => (
              <button key={d.day_number} type="button" role="menuitem" className={menuItem} onClick={run(() => onMoveToDay(d.day_number))}>
                Move to {dayLabel(startDate, d.day_number)}
              </button>
            ))}
          <div className="my-1 h-px bg-nordic/[0.08] dark:bg-ulthuan/10" />
          <button type="button" role="menuitem" autoFocus={count === 1} className={`${menuItem} !text-crimson dark:!text-salmon`} onClick={run(onDelete)}>
            Delete
          </button>
        </Popover>
      )}
    </>
  )
}

// ---------------------------------------------------------------------------
// The sheet

type SaveState = { state: 'idle' | 'saving' | 'saved' } | { state: 'error'; message: string; retry: () => void }

/**
 * The Planning sheet for one day: the user's Google Sheet columns, times
 * worked out automatically, changes saved as they're made.
 */
export function PlanSheet({
  tripId,
  startDate,
  days,
  day,
  canEdit,
  tabs,
  onDaysChange,
}: {
  tripId: string
  startDate: string
  days: TripDay[]
  day: number
  canEdit: boolean
  tabs: ReactNode
  onDaysChange: (days: TripDay[]) => void
}) {
  const { user } = useAuth()
  const [stops, setStops] = useState<Stop[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [save, setSave] = useState<SaveState>({ state: 'idle' })
  const [focusId, setFocusId] = useState<string | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)
  const [startOpen, setStartOpen] = useState(false)
  const [placeOpen, setPlaceOpen] = useState(false)
  const startRef = useRef<HTMLButtonElement>(null)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const pending = useRef(0)
  const failed = useRef(false)

  const load = useCallback(async () => {
    setLoadError(null)
    try {
      setStops(await listStops(tripId))
    } catch (err) {
      setLoadError(tripErrorMessage(err))
    }
  }, [tripId])

  useEffect(() => {
    void load()
  }, [load])

  /** Runs saves one after another; the status shows the latest outcome. */
  const persist = useCallback((op: () => Promise<unknown>) => {
    pending.current += 1
    failed.current = false
    setSave({ state: 'saving' })
    queue.current = queue.current.then(async () => {
      try {
        await op()
        pending.current -= 1
        if (pending.current === 0 && !failed.current) setSave({ state: 'saved' })
      } catch (err) {
        pending.current -= 1
        failed.current = true
        setSave({ state: 'error', message: tripErrorMessage(err), retry: () => persist(op) })
      }
    })
  }, [])

  const dayInfo = days.find((d) => d.day_number === day) ?? days[0]
  const dayStops = useMemo(
    () => (stops ?? []).filter((s) => s.day_number === day).sort((a, b) => a.position - b.position),
    [stops, day],
  )
  const schedule = useMemo(() => scheduleDay(dayInfo, dayStops), [dayInfo, dayStops])

  function patchStop(id: string, patch: StopPatch) {
    setStops((list) => (list ?? []).map((s) => (s.id === id ? { ...s, ...patch } : s)))
    persist(() => updateStop(id, patch))
  }

  function patchDay(patch: DayPatch) {
    onDaysChange(days.map((d) => (d.day_number === day ? { ...d, ...patch } : d)))
    persist(() => updateDay(tripId, day, patch))
  }

  async function onAdd() {
    const last = dayStops[dayStops.length - 1]
    setSave({ state: 'saving' })
    try {
      const created = await addStop(tripId, day, positionBetween(last?.position ?? null, null))
      setStops((list) => [...(list ?? []), created])
      setFocusId(created.id)
      setSave({ state: 'saved' })
    } catch (err) {
      setSave({ state: 'error', message: tripErrorMessage(err), retry: () => void onAdd() })
    }
  }

  function moveTo(id: string, toIndex: number) {
    const others = dayStops.filter((s) => s.id !== id)
    const before = others[toIndex - 1]?.position ?? null
    const after = others[toIndex]?.position ?? null
    patchStop(id, { position: positionBetween(before, after) })
  }

  function moveToDay(id: string, target: number) {
    const inTarget = (stops ?? []).filter((s) => s.day_number === target)
    const last = Math.max(0, ...inTarget.map((s) => s.position))
    patchStop(id, { day_number: target, position: last + 1 })
  }

  function remove(id: string) {
    setStops((list) => (list ?? []).filter((s) => s.id !== id))
    persist(() => deleteStop(id))
  }

  const recents = useMemo(() => loadRecentPlaces(user?.id), [user?.id])
  const th = 'whitespace-nowrap px-2 py-0 text-left text-[15px] font-semibold text-nordic dark:text-whiteout'
  const td = 'px-2 py-0 align-middle'

  return (
    <section aria-label="Plan" className="mt-[30px]">
      {/* Day tabs on the left; start time, save status and the link button on the right. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-full min-w-0 sm:w-auto sm:flex-1">{tabs}</div>
        <div className="flex flex-wrap items-center gap-3">
          <p role="status" aria-live="polite" className={`text-[13px] ${save.state === 'error' ? 'text-error dark:text-error-dark' : muted}`}>
            {save.state === 'saving' && 'Saving…'}
            {save.state === 'saved' && 'Saved'}
            {save.state === 'error' && (
              <>
                <span title={save.message}>Couldn't save. </span>
                <button type="button" onClick={save.retry} className="font-semibold underline underline-offset-2">
                  Try again
                </button>
              </>
            )}
          </p>
          {canEdit ? (
            <button
              ref={startRef}
              type="button"
              onClick={() => setStartOpen(true)}
              aria-label={`Day ${day} starts at ${formatClock(parseClock(dayInfo.start_time) ?? 540)}. Change`}
              className={`flex h-10 items-center gap-1.5 rounded-full px-3 text-[16px] hover:bg-nordic/[0.05] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog dark:hover:bg-ulthuan/[0.06] ${muted}`}
            >
              <ClockIcon />
              Starts <span className="font-semibold text-nordic dark:text-whiteout">{formatClock(parseClock(dayInfo.start_time) ?? 540)}</span>
              <PencilIcon />
            </button>
          ) : (
            <p className={`flex items-center gap-1.5 text-[16px] ${muted}`}>
              <ClockIcon /> Starts <span className="font-semibold text-nordic dark:text-whiteout">{formatClock(parseClock(dayInfo.start_time) ?? 540)}</span>
            </p>
          )}
          {startOpen && (
            <TimeEditor
              anchor={startRef}
              label={`Day ${day} starts at`}
              value={formatClock(parseClock(dayInfo.start_time) ?? 540)}
              onSave={(t) => patchDay({ start_time: t })}
              onClose={() => setStartOpen(false)}
            />
          )}
          {canEdit && (
            <Link
              to="/find-places"
              aria-label="Find places from a link"
              className="flex h-11 items-center gap-2 rounded-full border-2 border-frog/15 bg-whiteout px-4 text-[15px] font-medium text-nordic shadow-[0_2px_10px_rgba(0,51,68,0.06)] hover:border-frog focus:outline-none focus-visible:ring-2 focus-visible:ring-frog dark:border-ulthuan/10 dark:bg-feather dark:text-whiteout"
            >
              <LinkIcon />
              <span className="hidden sm:inline">Find places from a link</span>
            </Link>
          )}
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-[24px] border-2 border-frog/15 bg-whiteout/85 shadow-panel backdrop-blur-sm dark:border-ulthuan/10 dark:bg-feather/85 dark:shadow-panel-dark">
        {stops === null && !loadError && <p className={`px-6 py-8 text-[15px] ${muted}`}>Loading plan…</p>}
        {loadError && (
          <div className="px-6 py-8">
            <p className="text-[15px] text-error dark:text-error-dark">Couldn't load the plan. {loadError}</p>
            <button type="button" onClick={() => void load()} className={`${smallGreen} mt-4`}>
              Try again
            </button>
          </div>
        )}
        {stops !== null && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1060px] border-collapse">
              <thead>
                <tr className="h-[60px] border-b border-nordic/[0.06] bg-nordic/[0.035] dark:border-ulthuan/[0.08] dark:bg-ulthuan/[0.04]">
                  <th className="w-10" aria-label="Reorder" />
                  <th className={`${th} w-[190px]`}>Start at</th>
                  <th className={`${th} sticky left-0 z-[1] w-[200px] bg-[#F7F8F7] dark:bg-[#15292E] md:static md:bg-transparent md:dark:bg-transparent`}>Destination</th>
                  <th className={`${th} w-[150px]`}>Travel by</th>
                  <th className={`${th} w-[140px]`}>Time</th>
                  <th className={`${th} w-[112px] !text-right`}>Travel (min)</th>
                  <th className={`${th} w-[100px] !text-right`}>Stay (min)</th>
                  <th className={`${th} pl-5`}>Note</th>
                  <th className="w-12" aria-label="Options" />
                </tr>
              </thead>
              <tbody>
                {schedule.rows.map((row, index) => {
                  const s = row.stop
                  return (
                    <tr
                      key={s.id}
                      onDragOver={(e) => {
                        if (!dragId) return
                        e.preventDefault()
                        setOverId(s.id)
                      }}
                      onDrop={(e) => {
                        e.preventDefault()
                        // Dropping on a row takes that row's place (above it when
                        // moving up, below it when moving down).
                        if (dragId && dragId !== s.id) moveTo(dragId, index)
                        setDragId(null)
                        setOverId(null)
                      }}
                      className={`group h-[66px] border-b border-nordic/[0.06] hover:bg-frog/[0.07] dark:border-ulthuan/[0.08] ${overId === s.id && dragId !== s.id ? 'shadow-[inset_0_2px_0_#BEC187]' : ''} ${dragId === s.id ? 'opacity-50' : ''}`}
                    >
                      <td className="pl-3">
                        {canEdit && (
                          <span
                            draggable
                            aria-hidden
                            title="Drag to reorder"
                            onDragStart={(e) => {
                              setDragId(s.id)
                              e.dataTransfer.effectAllowed = 'move'
                              e.dataTransfer.setData('text/plain', s.id)
                            }}
                            onDragEnd={() => {
                              setDragId(null)
                              setOverId(null)
                            }}
                            className="flex h-8 w-5 cursor-grab items-center justify-center text-nordic/40 opacity-0 group-hover:opacity-100 dark:text-whiteout/40"
                          >
                            <svg width="8" height="14" viewBox="0 0 8 14" aria-hidden>
                              {[2, 7, 12].map((y) => (
                                <g key={y}>
                                  <circle cx="1.5" cy={y} r="1.3" fill="currentColor" />
                                  <circle cx="6.5" cy={y} r="1.3" fill="currentColor" />
                                </g>
                              ))}
                            </svg>
                          </span>
                        )}
                      </td>
                      <td className={td}>
                        {row.ownStart ? (
                          canEdit ? (
                            <button
                              type="button"
                              aria-label={`Start at: ${row.startAt || 'not set'}. Change`}
                              onClick={() => setPlaceOpen(true)}
                              className={`block w-full truncate rounded-[8px] px-2 py-1.5 text-left text-[15px] hover:bg-nordic/[0.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog dark:hover:bg-ulthuan/[0.05] ${row.startAt ? 'text-nordic dark:text-whiteout' : 'text-nordic/30 dark:text-ulthuan/30'}`}
                            >
                              {row.startAt || 'starting point'}
                            </button>
                          ) : (
                            <span className="block truncate px-2 text-[15px] text-nordic dark:text-whiteout">{row.startAt}</span>
                          )
                        ) : (
                          <span className={`block truncate px-2 text-[15px] ${muted}`}>{row.startAt || '–'}</span>
                        )}
                      </td>
                      <td className={`${td} sticky left-0 z-[1] bg-[#FAFAFA] group-hover:bg-[#F6F6EF] dark:bg-[#11252B] dark:group-hover:bg-[#182D2E] md:static md:bg-transparent md:group-hover:bg-transparent md:dark:bg-transparent md:dark:group-hover:bg-transparent`}>
                        {canEdit ? (
                          <DestinationCell value={s.destination} autoFocus={focusId === s.id} onCommit={(v) => v !== s.destination && patchStop(s.id, { destination: v })} />
                        ) : (
                          <span className="block truncate px-2 text-[15px] text-nordic dark:text-whiteout">{s.destination}</span>
                        )}
                      </td>
                      <td className={td}>
                        {canEdit ? <TravelCell value={s.travel_mode} onPick={(m) => patchStop(s.id, { travel_mode: m })} /> : s.travel_mode && <TravelPill mode={s.travel_mode} />}
                      </td>
                      <td className={td}>
                        <TimeCell
                          leave={row.leave}
                          arrive={row.arrive}
                          override={s.start_time_override}
                          canEdit={canEdit}
                          onSet={(t) => patchStop(s.id, { start_time_override: t })}
                        />
                      </td>
                      {(['travel_minutes', 'stay_minutes'] as const).map((key) => (
                        <td key={key} className={`${td} text-right`}>
                          {canEdit ? (
                            <CellText
                              value={s[key] === null ? '' : String(s[key])}
                              label={`${key === 'travel_minutes' ? 'Travel' : 'Stay'} minutes`}
                              placeholder="–"
                              numeric
                              align="right"
                              maxLength={4}
                              onCommit={(v) => patchStop(s.id, { [key]: v === '' ? null : Math.min(1440, Number(v)) })}
                            />
                          ) : (
                            <span className="px-2 text-[15px] tabular-nums text-nordic dark:text-whiteout">{s[key] ?? '–'}</span>
                          )}
                        </td>
                      ))}
                      <td className={`${td} pl-5`}>
                        {canEdit ? (
                          <CellText value={s.note} label="Note" placeholder="" maxLength={500} onCommit={(v) => patchStop(s.id, { note: v })} />
                        ) : (
                          <span className="block px-2 text-[15px] text-nordic dark:text-whiteout">{s.note}</span>
                        )}
                      </td>
                      <td className="pr-3 text-right">
                        {canEdit && (
                          <span className="inline-block opacity-0 focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                            <RowMenu
                              index={index}
                              count={dayStops.length}
                              days={days}
                              dayNumber={day}
                              startDate={startDate}
                              onMove={(delta) => moveTo(s.id, index + delta)}
                              onMoveToDay={(target) => moveToDay(s.id, target)}
                              onDelete={() => remove(s.id)}
                            />
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
                {canEdit ? (
                  <tr className="h-[60px] border-b border-nordic/[0.06] dark:border-ulthuan/[0.08]">
                    <td colSpan={9} className="px-3">
                      <button
                        type="button"
                        onClick={() => void onAdd()}
                        className={`flex h-10 items-center gap-4 rounded-[10px] px-2 text-[16px] hover:bg-frog/15 hover:text-nordic focus:outline-none focus-visible:ring-2 focus-visible:ring-frog dark:hover:text-whiteout ${muted}`}
                      >
                        <span aria-hidden className="w-3 text-center">
                          +
                        </span>
                        {dayStops.length === 0 ? 'Add your first stop' : 'Add a stop'}
                      </button>
                    </td>
                  </tr>
                ) : (
                  dayStops.length === 0 && (
                    <tr className="h-[60px]">
                      <td colSpan={9} className={`px-6 text-[15px] ${muted}`}>
                        No stops on this day yet.
                      </td>
                    </tr>
                  )
                )}
              </tbody>
              {dayStops.length > 0 && (
                <tfoot>
                  <tr className="h-[66px] bg-nordic/[0.035] text-[16px] font-medium text-nordic dark:bg-ulthuan/[0.04] dark:text-whiteout">
                    <td />
                    <td colSpan={4} className="px-2">
                      Day {day} · ends {formatClock(schedule.end)}
                    </td>
                    <td colSpan={4} className="px-6 text-right">
                      travel {formatDuration(schedule.travel)} · stay {formatDuration(schedule.stay)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>

      {placeOpen && (
        <StartPlacePicker
          near={null}
          recents={recents}
          onClose={() => setPlaceOpen(false)}
          onChoose={(p: StartPlace) => {
            setPlaceOpen(false)
            patchDay(p.lat !== null && p.lon !== null ? { start_place: p.label, start_lat: p.lat, start_lon: p.lon } : { start_place: p.label })
          }}
        />
      )}
    </section>
  )
}
