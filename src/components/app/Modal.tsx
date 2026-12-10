import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import closeLight from '../../assets/gourney/plan-modal-close-light.svg'
import closeDark from '../../assets/gourney/plan-modal-close-dark.svg'
import { Themed } from './AppLayout'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Figma "Create Trip" pop-up: the page behind is blurred (the top bar stays
 * sharp, as in the frame), and a 430px card with 35px corners sits in the
 * middle. Escape, the ✕ and a click on the blurred area close it (unless
 * `busy`). Focus stays inside while it's open and returns afterwards.
 */
export function Modal({
  title,
  subtitle,
  onClose,
  busy = false,
  children,
}: {
  title: string
  subtitle?: string
  onClose: () => void
  busy?: boolean
  children: ReactNode
}) {
  const cardRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const subId = useId()
  const closeRef = useRef(onClose)
  const busyRef = useRef(busy)
  closeRef.current = onClose
  busyRef.current = busy

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // Focus the first field (or the card) once it's on screen.
    const card = cardRef.current
    const first = card?.querySelector<HTMLElement>('input, textarea, select') ?? card
    first?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyRef.current) {
        e.stopPropagation()
        closeRef.current()
      }
      if (e.key === 'Tab' && card) {
        const items = Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE))
        if (items.length === 0) return
        const firstItem = items[0]
        const lastItem = items[items.length - 1]
        if (e.shiftKey && document.activeElement === firstItem) {
          e.preventDefault()
          lastItem.focus()
        } else if (!e.shiftKey && document.activeElement === lastItem) {
          e.preventDefault()
          firstItem.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [])

  return createPortal(
    <div
      className="fixed inset-0 z-[35] flex items-start justify-center overflow-y-auto bg-whiteout/10 px-4 pb-28 pt-[72px] backdrop-blur-[18px] sm:items-center sm:pb-10 dark:bg-feather/20"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subId : undefined}
        tabIndex={-1}
        className="relative w-full max-w-[430px] rounded-card border-[3px] border-frog/15 bg-whiteout px-5 pb-[41px] pt-[36px] shadow-[0_0_40px_0_rgba(0,51,68,0.15)] focus:outline-none sm:px-[42px] dark:border-ulthuan/10 dark:bg-feather dark:shadow-[0_0_40px_0_rgba(0,0,0,0.35)]"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close"
          className="absolute right-[15px] top-[15px] flex size-[38px] items-center justify-center rounded-full hover:bg-frog/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-frog disabled:opacity-50"
        >
          <Themed light={closeLight} dark={closeDark} className="size-6" />
        </button>
        <h2 id={titleId} className="-ml-[5px] pr-3 font-display text-[clamp(32px,8vw,40px)] font-bold leading-[1.115] text-nordic dark:text-whiteout">
          {title}
        </h2>
        {subtitle && (
          <p id={subId} className="-ml-[2px] mt-[5px] text-[12px] leading-[14.4px] text-nordic/50 dark:text-whiteout/50">
            {subtitle}
          </p>
        )}
        {children}
      </div>
    </div>,
    document.body,
  )
}
