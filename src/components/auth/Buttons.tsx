import type { ButtonHTMLAttributes, ReactNode } from 'react'
import g1 from '../../assets/gourney/google-1.svg'
import g2 from '../../assets/gourney/google-2.svg'
import g3 from '../../assets/gourney/google-3.svg'
import g4 from '../../assets/gourney/google-4.svg'

type PrimaryProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean
  loadingText?: string
  children: ReactNode
}

/**
 * Figma button: Kiss a Frog fill, 40px tall, 18.4px corners, 14px Figtree Medium.
 * Text: Whiteout (light) / Nordic Noir (dark).
 */
export function PrimaryButton({ loading, loadingText, children, className = '', disabled, ...rest }: PrimaryProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={
        'block h-10 w-full rounded-field bg-frog text-[14px] font-medium text-whiteout transition ' +
        'hover:brightness-[1.04] active:brightness-95 ' +
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-frog focus-visible:ring-offset-2 focus-visible:ring-offset-whiteout ' +
        'disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:brightness-100 ' +
        'dark:text-nordic dark:focus-visible:ring-offset-feather ' +
        className
      }
    >
      {loading ? (loadingText ?? children) : children}
    </button>
  )
}

/** Google "G": four Figma vector layers stacked (16.6×17). */
function GoogleIcon() {
  return (
    <span aria-hidden className="relative block h-[17px] w-[16.6px] shrink-0">
      {[g1, g2, g3, g4].map((src) => (
        <img key={src} src={src} alt="" className="absolute inset-0 h-full w-full" />
      ))}
    </span>
  )
}

/**
 * "Continue with Google". Disabled placeholder until Google sign-in is set up
 * (brief: Google comes last). Keeps the Figma look; not clickable.
 */
export function GoogleButton() {
  return (
    <button
      type="button"
      disabled
      title="Google sign-in is coming soon"
      aria-label="Continue with Google (coming soon)"
      className={
        'flex h-10 w-full cursor-not-allowed items-center justify-center gap-[9px] rounded-field border-2 ' +
        'border-frog/15 bg-whiteout text-[14px] font-medium text-nordic ' +
        'dark:border-ulthuan/10 dark:bg-feather dark:text-whiteout'
      }
    >
      <GoogleIcon />
      <span>Continue with Google</span>
    </button>
  )
}

/** "—— or ——": 2.76px lines (Dark Side 15% / Ulthuan 10%), "or" in 12px describe text. */
export function OrDivider() {
  return (
    <div className="flex items-center gap-[13px] px-1" role="separator" aria-label="or">
      <span className="h-[2.76px] flex-1 rounded-full bg-darkside/15 dark:bg-ulthuan/10" />
      <span aria-hidden className="text-[12px] text-nordic/50 dark:text-whiteout/50">
        or
      </span>
      <span className="h-[2.76px] flex-1 rounded-full bg-darkside/15 dark:bg-ulthuan/10" />
    </div>
  )
}

/** Form-level error (e.g. wrong password, timeout). Announced by screen readers. */
export function FormError({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <p
      role="alert"
      className="rounded-field border-2 border-error/30 bg-error/5 px-4 py-2 text-center text-[12px] font-medium text-error dark:border-error-dark/30 dark:bg-error-dark/10 dark:text-error-dark"
    >
      {message}
    </p>
  )
}
