import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react'
import keyLight from '../../assets/gourney/icon-key-light.svg'
import keyDark from '../../assets/gourney/icon-key-dark.svg'
import eyeLight from '../../assets/gourney/icon-eye-light.svg'
import eyeDark from '../../assets/gourney/icon-eye-dark.svg'
import eyeCloseLight from '../../assets/gourney/icon-eye-close-light.svg'
import eyeCloseDark from '../../assets/gourney/icon-eye-close-dark.svg'
import { borderClass, inputClass, labelClass } from './styles'

export type IconPair = { light: string; dark: string }

/** 15×13 field icon; the 20% opacity is part of the Figma SVGs. */
export function ThemedIcon({ icon, className = '' }: { icon: IconPair; className?: string }) {
  return (
    <>
      <img src={icon.light} alt="" aria-hidden width={15} height={13} className={`dark:hidden ${className}`} />
      <img src={icon.dark} alt="" aria-hidden width={15} height={13} className={`hidden dark:block ${className}`} />
    </>
  )
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  icon?: IconPair
  error?: string
  hint?: string
}

export function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error) {
    return (
      <p id={id} className="mt-1 pl-[5px] text-[11px] font-medium text-error dark:text-error-dark">
        {error}
      </p>
    )
  }
  if (hint) {
    return (
      <p id={id} className="mt-1 pl-[5px] text-[10px] font-normal text-nordic/50 dark:text-whiteout/50">
        {hint}
      </p>
    )
  }
  return null
}

export const TextField = forwardRef<HTMLInputElement, FieldProps>(function TextField(
  { label, icon, error, hint, className = '', id, ...rest },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  const msgId = `${inputId}-msg`
  return (
    <div className={className}>
      <label htmlFor={inputId} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        {icon && <ThemedIcon icon={icon} className="pointer-events-none absolute left-[17px] top-[14px]" />}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? msgId : undefined}
          className={`${inputClass} ${icon ? 'pl-[42px]' : 'pl-4'} pr-4 ${borderClass(Boolean(error))}`}
          {...rest}
        />
      </div>
      <FieldMessage id={msgId} error={error} hint={hint} />
    </div>
  )
})

/** Password field: key icon left, eye show/hide toggle right. */
export const PasswordField = forwardRef<HTMLInputElement, Omit<FieldProps, 'icon' | 'type'>>(function PasswordField(
  { label, error, hint, className = '', id, ...rest },
  ref,
) {
  const [visible, setVisible] = useState(false)
  const autoId = useId()
  const inputId = id ?? autoId
  const msgId = `${inputId}-msg`
  return (
    <div className={className}>
      <label htmlFor={inputId} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <ThemedIcon icon={{ light: keyLight, dark: keyDark }} className="pointer-events-none absolute left-[17px] top-[14px]" />
        <input
          ref={ref}
          id={inputId}
          type={visible ? 'text' : 'password'}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? msgId : undefined}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={`${inputClass} pl-[42px] pr-[46px] ${borderClass(Boolean(error))}`}
          {...rest}
        />
        {/* The eye sits 23px from the right edge (Figma); the 35px button keeps it easy to tap. */}
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          aria-controls={inputId}
          className="absolute right-[13px] top-1/2 flex size-[35px] -translate-y-1/2 items-center justify-center rounded-[10px] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog"
        >
          {/* Hidden password: open eye (Figma default). Shown password: closed eye (Figma "Eye Close Icon"). */}
          <ThemedIcon icon={visible ? { light: eyeCloseLight, dark: eyeCloseDark } : { light: eyeLight, dark: eyeDark }} />
        </button>
      </div>
      <FieldMessage id={msgId} error={error} hint={hint} />
    </div>
  )
})
