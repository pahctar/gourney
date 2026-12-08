import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, type Location } from 'react-router-dom'
import { AuthCard, AuthLayout } from '../components/auth/AuthLayout'
import { FormError, GoogleButton, OrDivider, PrimaryButton } from '../components/auth/Buttons'
import { linkClass } from '../components/auth/styles'
import { PasswordField, TextField } from '../components/auth/Fields'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { withTimeout } from '../lib/timeout'
import { loginErrorMessage } from '../lib/authErrors'
import { MSG } from '../lib/messages'
import { validateEmail, validateLoginPassword } from '../lib/validation'
import logoLight from '../assets/gourney/raster/logo-light-theme@3x.png'
import logoDark from '../assets/gourney/raster/logo-dark-theme@3x.png'
import wordLight from '../assets/gourney/raster/wordmark-light@3x.png'
import wordDark from '../assets/gourney/raster/wordmark-dark@3x.png'
import emailLight from '../assets/gourney/icon-email-light.svg'
import emailDark from '../assets/gourney/icon-email-dark.svg'

type FieldErrors = { email?: string; password?: string }

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: Location } | null)?.from?.pathname ?? '/welcome'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (loading) return
    setFormError(null)

    const errors: FieldErrors = {
      email: validateEmail(email),
      password: validateLoginPassword(password),
    }
    setFieldErrors(errors)
    if (errors.email || errors.password) return

    if (!isSupabaseConfigured) {
      setFormError(MSG.notConfigured)
      return
    }

    setLoading(true)
    try {
      const { error } = await withTimeout(
        supabase.auth.signInWithPassword({ email: email.trim(), password }),
      )
      if (error) {
        setFormError(loginErrorMessage(error))
        return
      }
      navigate(from, { replace: true })
    } catch (err) {
      setFormError(loginErrorMessage(err))
    } finally {
      // Always reset, on success and failure (brief: never hang on "…ing").
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <AuthCard className="pt-[29px]">
        <img src={logoLight} alt="" aria-hidden width={81.63} height={62.71} className="mx-auto h-[62.71px] w-[81.63px] dark:hidden" />
        <img src={logoDark} alt="" aria-hidden width={81.63} height={62.71} className="mx-auto hidden h-[62.71px] w-[81.63px] dark:block" />

        {/* "Let's" (41.55px Comfortaa) + the "gourney" artwork, 18px apart, as in Figma. */}
        <h1 className="mt-[13px] flex items-start justify-center gap-[18px] font-display text-[41.55px] font-bold leading-[46px] text-nordic dark:text-whiteout">
          <span>Let’s</span>
          <img src={wordLight} alt="gourney" width={176} height={35} className="mt-[12.5px] h-[35px] w-[176px] dark:hidden" />
          <img src={wordDark} alt="gourney" width={176} height={35} className="mt-[12.5px] hidden h-[35px] w-[176px] dark:block" />
        </h1>
        <p className="mt-[2px] text-center text-[12px] text-nordic/50 dark:text-whiteout/50">Log-in to pick up where you left off</p>

        <form noValidate onSubmit={onSubmit} className="mt-[26px]">
          <TextField
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="example@email.com"
            icon={{ light: emailLight, dark: emailDark }}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            disabled={loading}
          />
          <PasswordField
            className="mt-[13px]"
            label="Password"
            name="password"
            autoComplete="current-password"
            placeholder="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            disabled={loading}
          />

          {formError && (
            <div className="mt-[13px]">
              <FormError message={formError} />
            </div>
          )}

          <PrimaryButton type="submit" className="mt-[23px]" loading={loading} loadingText="Logging in…">
            Log-in
          </PrimaryButton>
        </form>

        <div className="mt-[19px]">
          <OrDivider />
        </div>
        <div className="mt-[15px]">
          <GoogleButton />
        </div>

        <p className="mt-[31px] text-center text-[12px] text-nordic/50 dark:text-whiteout/50">
          New to gourney?{' '}
          <Link to="/signup" className={linkClass}>
            Create an account
          </Link>
        </p>
      </AuthCard>
    </AuthLayout>
  )
}
