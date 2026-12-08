import type { ReactNode } from 'react'
import bgLight from '../../assets/gourney/raster/auth-bg-light.jpg'
import bgDark from '../../assets/gourney/raster/auth-bg-dark.jpg'

/**
 * Background of the Log-in / Sign-up / Create profile frames: Whiteout (dark:
 * Feather) with the blurred blobs and swirl, pre-composited by
 * scripts/build-assets.cjs. The 3200×1800 image is centred like the Figma frame.
 */
export function AuthLayout({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-whiteout supports-[height:100dvh]:min-h-[100dvh] dark:bg-feather">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[1800px] w-[3200px] -translate-x-1/2 -translate-y-1/2">
        <img src={bgLight} alt="" width={3200} height={1800} className="h-full w-full dark:hidden" />
        <img src={bgDark} alt="" width={3200} height={1800} className="hidden h-full w-full dark:block" />
      </div>
      <main className={`relative flex min-h-screen items-center justify-center px-4 py-8 supports-[height:100dvh]:min-h-[100dvh] ${className}`}>
        {children}
      </main>
    </div>
  )
}

/**
 * The auth card: 430px wide, 35px corners, 3px border. Content is 340px wide
 * (42px padding + 3px border each side), like the Figma fields.
 */
export function AuthCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`w-full max-w-[430px] rounded-card border-[3px] border-frog/15 bg-whiteout px-5 pb-[31px] shadow-card sm:px-[42px] dark:border-ulthuan/10 dark:bg-feather ${className}`}
    >
      {children}
    </div>
  )
}
