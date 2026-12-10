import { useEffect, useId, useRef, useState, type ChangeEvent, type KeyboardEvent, type ReactNode, type Ref } from 'react'
import { FieldMessage, ThemedIcon } from '../auth/Fields'
import { borderClass, inputClass, labelClass } from '../auth/styles'
import { searchPlaces, type PlaceKind, type PlaceSuggestion } from '../../lib/places'
import { noPlacesMessage, searchDownMessage } from '../../lib/tripMessages'
import { CARET_ICON, PIN_ICON, popoverClass } from './tripFieldStyles'
import {
  isoToTripText,
  longDateLabel,
  maskTripDate,
  monthTitle,
  monthWeeks,
  parseTripDate,
  todayIso,
} from '../../lib/tripDates'
/** "Samut" in "Samut Prakan": the typed part bold, the rest lighter. */
export function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  const at = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1
  if (at < 0) return <span className="font-semibold text-nordic dark:text-whiteout">{text}</span>
  return (
    <span className="text-nordic/60 dark:text-whiteout/60">
      {text.slice(0, at)}
      <b className="font-bold text-nordic dark:text-whiteout">{text.slice(at, at + q.length)}</b>
      {text.slice(at + q.length)}
    </span>
  )
}

/** Round icon at the start of a place row. */
export function RowIcon({ children }: { children: ReactNode }) {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-nordic/[0.06] text-nordic/60 dark:bg-ulthuan/10 dark:text-ulthuan/70">
      {children}
    </span>
  )
}

/** Credit required by OpenStreetMap's licence wherever its data is shown. */
export function OsmCredit({ className = '' }: { className?: string }) {
  return <p className={`text-[10px] text-nordic/40 dark:text-whiteout/40 ${className}`}>Search © OpenStreetMap contributors</p>
}

/**
 * Destination: type a city or area and pick from the drop-down (iOS-style:
 * pin, the matched part in bold, province/country in grey). The typed text
 * is kept if nothing is picked.
 */
export function PlaceField({
  label,
  placeholder,
  kind,
  value,
  onChange,
  error,
  disabled,
  className = '',
  listClassName = 'left-0 w-full',
}: {
  label: string
  placeholder: string
  kind: PlaceKind
  value: string
  /** `place` is set when a suggestion was picked, null while typing. */
  onChange: (value: string, place: PlaceSuggestion | null) => void
  error?: string
  disabled?: boolean
  className?: string
  /** Position/width of the drop-down (e.g. wider than a half-width field). */
  listClassName?: string
}) {
  const id = useId()
  const listId = `${id}-list`
  const msgId = `${id}-msg`
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState<PlaceSuggestion[]>([])
  const [searching, setSearching] = useState(false)
  const [failed, setFailed] = useState(false)
  const [active, setActive] = useState(-1)
  const [query, setQuery] = useState('')

  // Debounced search; stale answers are dropped.
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([])
      setSearching(false)
      return
    }
    setSearching(true)
    const controller = new AbortController()
    const t = setTimeout(async () => {
      let found: PlaceSuggestion[] = []
      let down = false
      try {
        found = await searchPlaces(query, kind, { signal: controller.signal, limit: 8 })
      } catch {
        down = true
      }
      if (!controller.signal.aborted) {
        setResults(found)
        setFailed(down)
        setActive(-1)
        setSearching(false)
      }
    }, 250)
    return () => {
      clearTimeout(t)
      controller.abort()
    }
  }, [query, kind])

  const showList = open && query.trim().length >= 2

  function pick(s: PlaceSuggestion) {
    onChange(s.label, s)
    setOpen(false)
    setResults([])
    setQuery('')
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!showList) return
    if (e.key === 'Escape') {
      e.stopPropagation()
      setOpen(false)
      return
    }
    if (results.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (a + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a <= 0 ? results.length - 1 : a - 1))
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      pick(results[active])
    }
  }

  return (
    <div className={`relative ${className}`}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <ThemedIcon icon={PIN_ICON} className="pointer-events-none absolute left-[20px] top-[14px]" />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? msgId : undefined}
          // Safari shows its contact AutoFill button on address-like fields;
          // it leaves fields whose name contains "search" alone.
          name={`place-search-${kind}`}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={120}
          placeholder={placeholder}
          disabled={disabled}
          value={value}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            onChange(e.target.value, null)
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className={`${inputClass} truncate pl-[45px] pr-[30px] ${borderClass(Boolean(error))}`}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onMouseDown={(e) => {
            e.preventDefault()
            inputRef.current?.focus()
          }}
          className="absolute right-[7px] top-1/2 flex size-6 -translate-y-1/2 items-center justify-center"
        >
          <ThemedIcon icon={CARET_ICON} />
        </button>
      </div>
      {showList && (
        <div
          className={`absolute top-[calc(100%+6px)] overflow-hidden ${popoverClass} ${listClassName}`}
          onMouseDown={(e) => e.preventDefault()}
        >
          <ul
            id={listId}
            role="listbox"
            aria-label={`${label} suggestions`}
            className="max-h-[320px] divide-y divide-nordic/[0.08] overflow-y-auto dark:divide-ulthuan/10"
          >
            {results.map((s, i) => (
              <li
                key={s.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onClick={() => pick(s)}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 ${i === active ? 'bg-frog/15' : ''}`}
              >
                <RowIcon>
                  <ThemedIcon icon={PIN_ICON} />
                </RowIcon>
                <span className="min-w-0">
                  <span className="block truncate text-[14px]">
                    <Highlight text={s.name} query={query} />
                  </span>
                  {s.detail && <span className="block truncate text-[12px] text-nordic/50 dark:text-whiteout/50">{s.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
          {searching && results.length === 0 && (
            <p role="status" className="px-4 py-3 text-[13px] text-nordic/50 dark:text-whiteout/50">
              Searching…
            </p>
          )}
          {!searching && results.length === 0 && (
            <p role="status" className="px-4 py-3 text-[13px] text-nordic/60 dark:text-whiteout/60">
              {failed ? searchDownMessage(query) : noPlacesMessage(query)}
            </p>
          )}
          <OsmCredit className="border-t border-nordic/[0.08] px-4 py-1.5 text-right dark:border-ulthuan/10" />
        </div>
      )}
      <FieldMessage id={msgId} error={error} />
    </div>
  )
}

const WEEKDAY_HEADS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

function Chevron({ flip = false }: { flip?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className={flip ? 'rotate-180' : ''}>
      <path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * Little month calendar under a date box. `selected` is this box's date;
 * `rangeStart`/`rangeEnd` shade the trip's days; days outside `min`/`max`
 * can't be picked.
 */
export function TripCalendar({
  label,
  selected,
  rangeStart,
  rangeEnd,
  min,
  max,
  onPick,
  className = '',
  today = todayIso(),
}: {
  label: string
  selected: string | null
  rangeStart: string | null
  rangeEnd: string | null
  min?: string | null
  max?: string | null
  onPick: (iso: string) => void
  className?: string
  today?: string
}) {
  const startFrom = selected ?? rangeStart ?? min ?? today
  const [view, setView] = useState(() => ({ y: Number(startFrom.slice(0, 4)), m: Number(startFrom.slice(5, 7)) - 1 }))

  // Follow the date as it's typed.
  useEffect(() => {
    if (selected) setView({ y: Number(selected.slice(0, 4)), m: Number(selected.slice(5, 7)) - 1 })
  }, [selected])

  const step = (delta: number) =>
    setView(({ y, m }) => {
      const n = y * 12 + m + delta
      return { y: Math.floor(n / 12), m: n % 12 }
    })

  const lo = rangeStart && rangeEnd && rangeStart <= rangeEnd ? rangeStart : null
  const hi = lo ? rangeEnd : null
  const navBtn =
    'flex size-8 items-center justify-center rounded-full text-nordic/70 hover:bg-frog/20 focus:outline-none dark:text-whiteout/70'

  return (
    <div
      role="dialog"
      aria-label={`${label} calendar`}
      className={`w-[272px] p-3 ${popoverClass} ${className}`}
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="flex items-center justify-between">
        <button type="button" tabIndex={-1} aria-label="Previous month" className={navBtn} onClick={() => step(-1)}>
          <Chevron />
        </button>
        <p aria-live="polite" className="font-display text-[15px] font-bold text-nordic dark:text-whiteout">
          {monthTitle(view.y, view.m)}
        </p>
        <button type="button" tabIndex={-1} aria-label="Next month" className={navBtn} onClick={() => step(1)}>
          <Chevron flip />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-7 text-center text-[10px] text-nordic/50 dark:text-whiteout/50" aria-hidden>
        {WEEKDAY_HEADS.map((d) => (
          <span key={d} className="py-1">
            {d}
          </span>
        ))}
      </div>
      {monthWeeks(view.y, view.m).map((week, w) => (
        <div key={w} className="grid grid-cols-7">
          {week.map((iso, i) => {
            if (!iso) return <span key={`b${i}`} className="h-9" />
            const disabled = Boolean((min && iso < min) || (max && iso > max))
            const isEnd = iso === lo || iso === hi || iso === selected
            const inRange = Boolean(lo && hi && iso > lo && iso < hi)
            // The shaded strip runs between the two ends.
            const strip =
              lo && hi && lo !== hi
                ? iso === lo
                  ? 'bg-gradient-to-r from-transparent from-50% to-frog/25 to-50%'
                  : iso === hi
                    ? 'bg-gradient-to-l from-transparent from-50% to-frog/25 to-50%'
                    : inRange
                      ? 'bg-frog/25'
                      : ''
                : ''
            return (
              <div key={iso} className={`flex h-9 items-center justify-center ${strip}`}>
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={disabled}
                  aria-label={longDateLabel(iso)}
                  aria-pressed={iso === selected}
                  aria-current={iso === today ? 'date' : undefined}
                  onClick={() => onPick(iso)}
                  className={`flex size-8 items-center justify-center rounded-full text-[13px] font-medium focus:outline-none disabled:cursor-not-allowed disabled:opacity-25 ${
                    isEnd
                      ? 'bg-frog text-nordic'
                      : `text-nordic hover:bg-frog/30 dark:text-whiteout ${iso === today ? 'ring-1 ring-inset ring-nordic/40 dark:ring-ulthuan/50' : ''}`
                  }`}
                >
                  {Number(iso.slice(8))}
                </button>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

/**
 * Figma "DD/MM/YY" box. Clicking it opens a little calendar; typing still
 * works (slashes are added automatically).
 */
export function TripDateField({
  label,
  value,
  onChange,
  onPick,
  error,
  disabled,
  className = '',
  align = 'left',
  rangeStart = null,
  rangeEnd = null,
  min,
  max,
  inputRef,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  /** Called after a day is picked in the calendar (with its ISO date). */
  onPick?: (iso: string) => void
  error?: string
  disabled?: boolean
  className?: string
  /** Which edge the calendar lines up with. */
  align?: 'left' | 'right'
  rangeStart?: string | null
  rangeEnd?: string | null
  min?: string | null
  max?: string | null
  inputRef?: Ref<HTMLInputElement>
}) {
  const id = useId()
  const msgId = `${id}-msg`
  const [open, setOpen] = useState(false)
  const parsed = parseTripDate(value)
  const selected = parsed.ok ? parsed.value : null

  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="DD/MM/YY"
          maxLength={10}
          disabled={disabled}
          value={value}
          aria-haspopup="dialog"
          aria-expanded={open}
          onChange={(e) => onChange(maskTripDate(e.target.value))}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && open) {
              e.stopPropagation()
              setOpen(false)
            }
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? msgId : undefined}
          className={`${inputClass} px-3 text-center ${borderClass(Boolean(error))}`}
        />
        {open && !disabled && (
          <TripCalendar
            label={label}
            selected={selected}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            min={min}
            max={max}
            className={`absolute top-[calc(100%+6px)] ${align === 'right' ? 'right-0' : 'left-0'}`}
            onPick={(iso) => {
              onChange(isoToTripText(iso))
              setOpen(false)
              onPick?.(iso)
            }}
          />
        )}
      </div>
      <FieldMessage id={msgId} error={error} />
    </div>
  )
}
