import { useEffect, useId, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { FieldMessage, ThemedIcon } from '../auth/Fields'
import { borderClass, inputClass, labelClass } from '../auth/styles'
import { searchPlaces, type PlaceKind, type PlaceSuggestion } from '../../lib/places'
import { maskTripDate } from '../../lib/tripDates'
import pinLight from '../../assets/gourney/plan-field-pin-light.svg'
import pinDark from '../../assets/gourney/plan-field-pin-dark.svg'
import caretLight from '../../assets/gourney/plan-field-caret-light.svg'
import caretDark from '../../assets/gourney/plan-field-caret-dark.svg'

/**
 * Figma "city/area" / "starting point" field: pin icon, text, ▾ caret.
 * Typing searches places (Photon / OpenStreetMap) and shows up to six
 * suggestions; the typed text is kept if the user picks none.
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
}: {
  label: string
  placeholder: string
  kind: PlaceKind
  value: string
  onChange: (value: string) => void
  error?: string
  disabled?: boolean
  className?: string
}) {
  const id = useId()
  const listId = `${id}-list`
  const msgId = `${id}-msg`
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState<PlaceSuggestion[]>([])
  const [active, setActive] = useState(-1)
  const [query, setQuery] = useState('')

  // Debounced search; stale answers are dropped.
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([])
      return
    }
    const controller = new AbortController()
    const t = setTimeout(async () => {
      const found = await searchPlaces(query, kind, controller.signal)
      if (!controller.signal.aborted) {
        setResults(found)
        setActive(-1)
      }
    }, 250)
    return () => {
      clearTimeout(t)
      controller.abort()
    }
  }, [query, kind])

  const showList = open && results.length > 0

  function pick(s: PlaceSuggestion) {
    onChange(s.label)
    setOpen(false)
    setResults([])
    setQuery('')
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!showList) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (a + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a <= 0 ? results.length - 1 : a - 1))
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      pick(results[active])
    } else if (e.key === 'Escape') {
      e.stopPropagation()
      setOpen(false)
    }
  }

  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <ThemedIcon icon={{ light: pinLight, dark: pinDark }} className="pointer-events-none absolute left-[20px] top-[14px]" />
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
          autoComplete="off"
          spellCheck={false}
          maxLength={120}
          placeholder={placeholder}
          disabled={disabled}
          value={value}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            onChange(e.target.value)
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
          <ThemedIcon icon={{ light: caretLight, dark: caretDark }} />
        </button>
        {showList && (
          <ul
            id={listId}
            role="listbox"
            aria-label={`${label} suggestions`}
            className="absolute left-0 top-[calc(100%+6px)] z-10 max-h-64 w-[max(100%,260px)] overflow-y-auto rounded-[15px] border-2 border-frog/15 bg-whiteout p-1.5 shadow-panel dark:border-ulthuan/10 dark:bg-feather dark:shadow-panel-dark"
          >
            {results.map((s, i) => (
              <li
                key={s.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault()
                  pick(s)
                }}
                onMouseEnter={() => setActive(i)}
                className={`cursor-pointer rounded-[10px] px-3 py-2 ${i === active ? 'bg-frog/15' : ''}`}
              >
                <span className="block truncate text-[14px] font-medium text-nordic dark:text-whiteout">{s.label}</span>
                {s.detail && <span className="block truncate text-[12px] text-nordic/50 dark:text-whiteout/50">{s.detail}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
      <FieldMessage id={msgId} error={error} />
    </div>
  )
}

/** Figma "DD/MM/YY" box: centred text, slashes added while typing. */
export function TripDateField({
  label,
  value,
  onChange,
  error,
  disabled,
  className = '',
}: {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  disabled?: boolean
  className?: string
}) {
  const id = useId()
  const msgId = `${id}-msg`
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="DD/MM/YY"
        maxLength={10}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(maskTripDate(e.target.value))}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? msgId : undefined}
        className={`${inputClass} px-3 text-center ${borderClass(Boolean(error))}`}
      />
      <FieldMessage id={msgId} error={error} />
    </div>
  )
}
