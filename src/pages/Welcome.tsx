import { useState } from 'react'
import { AuthCard, AuthLayout } from '../components/auth/AuthLayout'
import { PrimaryButton } from '../components/auth/Buttons'
import { useAuth } from '../lib/auth'
import { useProfile } from '../lib/profile'
import logoLight from '../assets/gourney/raster/logo-light-theme@3x.png'
import logoDark from '../assets/gourney/raster/logo-dark-theme@3x.png'

/** Placeholder landing page after log-in (Home design is unfinished). */
export default function Welcome() {
  const { signOut } = useAuth()
  const { profile } = useProfile()
  const [signingOut, setSigningOut] = useState(false)

  async function onSignOut() {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <AuthLayout>
      <AuthCard className="pt-[34px] text-center">
        {profile?.avatar_url ? (
          <img src={profile.avatar_url} alt="" width={90} height={90} className="mx-auto size-[90px] rounded-full object-cover" />
        ) : (
          <>
            <img src={logoLight} alt="" aria-hidden width={81.63} height={62.71} className="mx-auto h-[62.71px] w-[81.63px] dark:hidden" />
            <img src={logoDark} alt="" aria-hidden width={81.63} height={62.71} className="mx-auto hidden h-[62.71px] w-[81.63px] dark:block" />
          </>
        )}
        <h1 className="mt-6 break-words font-display text-[32px] font-bold leading-tight text-nordic dark:text-whiteout">
          Welcome, {profile?.display_name}
        </h1>
        <PrimaryButton type="button" className="mt-8" onClick={onSignOut} loading={signingOut} loadingText="Logging out…">
          Log out
        </PrimaryButton>
      </AuthCard>
    </AuthLayout>
  )
}
