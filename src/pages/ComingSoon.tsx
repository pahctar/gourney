import { Link } from 'react-router-dom'

/** Placeholder for pages whose features come in later steps. */
export default function ComingSoon({ name }: { name: string }) {
  return (
    <div className="max-w-[640px] pt-6 sm:pt-12">
      <h1 className="font-display text-[30px] font-bold leading-tight text-nordic sm:text-[36px] dark:text-whiteout">
        {name} is coming soon
      </h1>
      <p className="mt-4 text-[16px] text-nordic/50 dark:text-whiteout/50">We’re still building this part of Gourney.</p>
      <Link
        to="/home"
        className="mt-8 inline-flex h-14 w-[200px] items-center justify-center rounded-field bg-frog text-[22px] font-medium text-whiteout transition hover:brightness-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-frog focus-visible:ring-offset-2 dark:text-nordic"
      >
        Back to Home
      </Link>
    </div>
  )
}
