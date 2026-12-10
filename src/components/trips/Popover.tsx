import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { popoverClass } from './tripFieldStyles'

/**
 * A pop-up anchored under (or above, if there's no room) an element. Drawn
 * on top of the page so the sideways-scrolling sheet can't clip it. Closes
 * on Escape, on a click elsewhere, and when the page scrolls.
 */
export function Popover({
  anchor,
  onClose,
  children,
  align = 'left',
  className = '',
  label,
  role = 'dialog',
}: {
  anchor: RefObject<HTMLElement | null>
  onClose: () => void
  children: ReactNode
  align?: 'left' | 'right'
  className?: string
  label: string
  role?: 'dialog' | 'menu' | 'listbox'
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useLayoutEffect(() => {
    const place = () => {
      const a = anchor.current?.getBoundingClientRect()
      const box = boxRef.current
      if (!a || !box) return
      const w = box.offsetWidth
      const h = box.offsetHeight
      const below = a.bottom + 6
      const top = below + h > window.innerHeight - 8 && a.top - h - 6 > 8 ? a.top - h - 6 : below
      let left = align === 'right' ? a.right - w : a.left
      left = Math.max(8, Math.min(left, window.innerWidth - w - 8))
      setPos({ top, left })
    }
    place()
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (boxRef.current?.contains(t) || anchor.current?.contains(t)) return
      closeRef.current()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeRef.current()
        anchor.current?.focus()
      }
    }
    const onScroll = (e: Event) => {
      if (boxRef.current?.contains(e.target as Node)) return
      closeRef.current()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', place)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey, true)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', place)
    }
  }, [anchor, align])

  return createPortal(
    <div
      ref={boxRef}
      role={role}
      aria-label={label}
      style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}
      className={`fixed !z-30 ${popoverClass} ${className}`}
    >
      {children}
    </div>,
    document.body,
  )
}
