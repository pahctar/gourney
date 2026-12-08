import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthCard, AuthLayout } from '../components/auth/AuthLayout'
import { FormError, GoogleButton, OrDivider, PrimaryButton } from '../components/auth/Buttons'
import { linkClass } from '../components/auth/styles'
import { PasswordField, TextField } from '../components/auth/Fields'
import { FeatureCards } from '../components/auth/FeatureCards'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { withTimeout } from '../lib/timeout'
import { signupErrorMessage } from '../lib/authErrors'
import { MSG } from '../lib/messages'
import { isUsernameAvailable } from '../lib/username'
import {
  normalizeUsername,
  validateEmail,
  validateNewPassword,
  validatePasswordConfirm,
  validateUsername,
} from '../lib/validation'
import heroLight from '../assets/gourney/raster/hero-wordmark-light@3x.png'
import heroDark from '../assets/gourney/raster/hero-wordmark-dark@3x.png'
import userLight from '../assets/gourney/icon-user-light.svg'
import userDark from '../assets/gourney/icon-user-dark.svg'
import emailLight from '../assets/gourney/icon-email-light.svg'
import emailDark from '../assets/gourney/icon-email-dark.svg'

type Field = 'username' | 'email' | 'password' | 'confirm'
type FieldErrors = Partial<Record<Field, string>>

/**
 * "Let's gourney" + tagline.
 * From xl (1280px): Figma positions, relative to the left column's top-left
 * (x 148, y 193 in the 1440 frame). Below xl: a smaller centred version.
 */
function Hero() {
  const art = 'h-[33.7px] w-[170px] xl:absolute xl:left-[261.4px] xl:top-[29px] xl:h-[71.36px] xl:w-[359.76px]'
  return (
    <div className="text-center xl:text-left">
      <h1 className="relative -top-2 flex items-start justify-center gap-[15px] font-display text-[40px] font-bold leading-[45px] text-nordic xl:top-0 xl:relative xl:block xl:h-[95px] xl:text-[84.83px] xl:leading-[95px] dark:text-whiteout">
        <span className="xl:absolute xl:left-[25px] xl:top-0">Let’s</span>
        <img src={heroLight} alt="gourney" width={360} height={71} className={`mt-[13px] xl:mt-0 ${art} dark:hidden`} />
        <img src={heroDark} alt="gourney" width={360} height={71} className={`mt-[13px] hidden xl:mt-0 ${art} dark:block`} />
      </h1>
      <p className="mt-0.5 font-display text-[16px] font-bold text-tealkiss/70 xl:ml-[34px] xl:mt-[22px] xl:text-[30px] dark:text-ulthuan/70">
        go together, journey together
      </p>
    </div>
  )
}

export default function Signup() {
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const lastChecked = useRef<string>('')

  const setFieldError = (field: Field, message?: string) => setErrors((e) => ({ ...e, [field]: message }))

  /** On leaving the Username field: format check, then (quietly) availability. */
  async function onUsernameBlur() {
    const name = normalizeUsername(username)
    if (!name) return
    const formatError = validateUsername(name)
    if (formatError) return setFieldError('username', formatError)
    if (!isSupabaseConfigured || lastChecked.current === name) return
    lastChecked.current = name
    try {
      const free = await isUsernameAvailable(name)
      // Ignore stale answers if the user kept typing.
      if (normalizeUsername(username) === name) setFieldError('username', free ? undefined : MSG.usernameTaken)
    } catch {
      // Network trouble here is not worth an error; submit checks again.
      lastChecked.current = ''
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (loading) return
    setFormError(null)

    const name = normalizeUsername(username)
    const next: FieldErrors = {
      username: validateUsername(name),
      email: validateEmail(email),
      password: validateNewPassword(password),
      confirm: validatePasswordConfirm(password, confirm),
    }
    setErrors(next)
    if (Object.values(next).some(Boolean)) return

    if (!isSupabaseConfigured) {
      setFormError(MSG.notConfigured)
      return
    }

    setLoading(true)
    try {
      if (!(await isUsernameAvailable(name))) {
        setFieldError('username', MSG.usernameTaken)
        return
      }

      const { data, error } = await withTimeout(
        supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { username: name },
            // Confirmation link opens the app; same browser → signed in automatically.
            emailRedirectTo: `${window.location.origin}/login`,
          },
        }),
      )

      if (error) {
        console.error('Sign-up failed:', error)
        // A sign-up that fails in the database is almost always a username
        // taken in the moment between our check and the sign-up.
        if (error.code === 'unexpected_failure' && !(await isUsernameAvailable(name).catch(() => true))) {
          setFieldError('username', MSG.usernameTaken)
          return
        }
        const result = signupErrorMessage(error)
        if (result.field) setFieldError(result.field, result.message)
        else setFormError(result.message)
        return
      }

      // With "Confirm email" on, Supabase hides whether an email is registered:
      // an existing address comes back as a user with no identities.
      if (data.user && data.user.identities?.length === 0) {
        setFieldError('email', MSG.emailTaken)
        return
      }

      if (data.session) {
        // "Confirm email" is off in Supabase: the user is signed in already.
        navigate('/home', { replace: true })
        return
      }
      setSentTo(email.trim())
    } catch (err) {
      console.error('Sign-up failed:', err)
      setFormError(signupErrorMessage(err).message)
    } finally {
      // Always reset, on success and failure (brief: never hang on "…ing").
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      {/*
        One form, two layouts:
        - xl (≥1280px): Figma layout. Hero + scattered feature cards left, card right.
        - below: heading, card, then the feature cards stacked.
      */}
      <div className="relative mt-2 flex w-full max-w-[430px] flex-col items-center gap-5 sm:mt-0 xl:w-[1144px] xl:max-w-none xl:flex-row xl:gap-0 xl:pr-[20px]">
        {/* 900–1279px: vertical feature cards beside the heading and form (left: Available + Group, right: Plan). */}
        <div className="absolute inset-y-0 right-full mr-[clamp(20px,4vw,64px)] hidden min-[900px]:block xl:hidden">
          <FeatureCards layout="side-left" />
        </div>
        <div className="absolute inset-y-0 left-full ml-[clamp(20px,4vw,64px)] hidden min-[900px]:block xl:hidden">
          <FeatureCards layout="side-right" />
        </div>
        <div className="xl:relative xl:h-[650px] xl:w-[694px] xl:shrink-0">
          <Hero />
          <div className="hidden xl:block">
            <FeatureCards layout="scattered" />
          </div>
        </div>

        <AuthCard className="shrink-0 pt-[28px]">
          {sentTo ? (
            <div className="py-6 text-center" role="status">
              <h2 className="font-display text-[36px] font-bold leading-[41px] text-nordic dark:text-whiteout">Check your inbox</h2>
              <p className="mt-4 text-[14px] text-nordic/50 dark:text-whiteout/50">
                We sent a confirmation link to
                {/* Own line; only very long addresses wrap, and only when they must. */}
                <span className="my-1 block font-medium text-nordic [overflow-wrap:anywhere] dark:text-whiteout">{sentTo}.</span>
                Open it, then log in.
              </p>
              <Link to="/login" className={`mt-8 inline-block text-[14px] ${linkClass}`}>
                Back to log-in
              </Link>
            </div>
          ) : (
            <>
              {/* Figma: the heading starts 5px left of the fields. */}
              <div className="-ml-[5px]">
                <h2 className="font-display text-[36px] font-bold leading-[41px] text-nordic dark:text-whiteout">Get started</h2>
                <p className="mt-1 pl-[1px] text-[12px] text-nordic/50 dark:text-whiteout/50">
                  Welcome to gourney! Let’s create an account
                </p>
              </div>

              <form noValidate onSubmit={onSubmit} className="mt-5">
                <TextField
                  label="Username"
                  name="username"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={20}
                  placeholder="@username"
                  icon={{ light: userLight, dark: userDark }}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value.toLowerCase().replace(/[\s@]/g, ''))
                    if (errors.username) setFieldError('username', undefined)
                  }}
                  onBlur={onUsernameBlur}
                  error={errors.username}
                  disabled={loading}
                />
                <TextField
                  className="mt-[11px]"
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
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (errors.email) setFieldError('email', undefined)
                  }}
                  error={errors.email}
                  disabled={loading}
                />
                <PasswordField
                  className="mt-[11px]"
                  label="Password"
                  name="new-password"
                  autoComplete="new-password"
                  placeholder="password"
                  hint={MSG.passwordHint}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (errors.password) setFieldError('password', undefined)
                  }}
                  error={errors.password}
                  disabled={loading}
                />
                <PasswordField
                  className="mt-[11px]"
                  label="Confirm password"
                  name="confirm-password"
                  autoComplete="new-password"
                  placeholder="password"
                  value={confirm}
                  onChange={(e) => {
                    setConfirm(e.target.value)
                    if (errors.confirm) setFieldError('confirm', undefined)
                  }}
                  error={errors.confirm}
                  disabled={loading}
                />

                {formError && (
                  <div className="mt-[11px]">
                    <FormError message={formError} />
                  </div>
                )}

                <PrimaryButton type="submit" className="mt-[18px]" loading={loading} loadingText="Creating account…">
                  Sign-up
                </PrimaryButton>
              </form>

              <div className="mt-3">
                <OrDivider />
              </div>
              <div className="mt-3">
                <GoogleButton />
              </div>

              <p className="mt-3 text-center text-[12px] text-nordic/50 dark:text-whiteout/50">
                Already have an account?{' '}
                <Link to="/login" className={linkClass}>
                  Log-in
                </Link>
              </p>
            </>
          )}
        </AuthCard>

        {/* 640–899px: three vertical cards in a row under the form. Phones: horizontal cards stacked. */}
        <div className="hidden w-[600px] max-w-[calc(100vw-32px)] min-[640px]:block min-[900px]:hidden">
          <FeatureCards layout="row" />
        </div>
        <div className="w-full min-[640px]:hidden">
          <FeatureCards layout="stacked" />
        </div>
      </div>
    </AuthLayout>
  )
}
