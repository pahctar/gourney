import { useEffect, useId, useState, type Ref } from 'react'
import { FieldMessage } from '../auth/Fields'
import { borderClass, inputClass, labelClass } from '../auth/styles'
import { popoverClass } from './tripFieldStyles'
import {
  isoToTripText,
  longDateLabel,
  maskTripDate,
  monthTitle,
  monthWeeks,
  parseTripDate,
  todayIso,
} from '../../lib/tripDates'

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
