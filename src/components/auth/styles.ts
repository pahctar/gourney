// Shared class strings for the auth pages (Gourney Figma frames).

/** 10px Figtree label, 50% Nordic Noir (dark: 50% Whiteout). */
export const labelClass = 'mb-[2px] block pl-[5px] text-[10px] font-normal text-nordic/50 dark:text-whiteout/50'

/** Figma field: 340×40, 18.4px corners, 2px border; 14px Figtree Medium text. */
export const inputClass =
  'block h-10 w-full appearance-none rounded-field border-2 bg-whiteout text-[14px] font-medium text-nordic ' +
  // Focus: the 2px border turns Kiss a Frog (same thickness; no extra ring).
  'placeholder:text-nordic/20 focus:outline-none ' +
  'dark:bg-feather dark:text-whiteout dark:placeholder:text-ulthuan/20 ' +
  'disabled:cursor-not-allowed disabled:opacity-60'

export function borderClass(invalid: boolean) {
  return invalid
    ? 'border-error dark:border-error-dark'
    : 'border-frog/15 focus:border-frog dark:border-ulthuan/10 dark:focus:border-frog'
}

/** "New to gourney? Create an account" style footer link: Kiss a Frog, underlined. */
export const linkClass =
  'text-frog underline decoration-[10%] underline-offset-[12%] hover:text-tealkiss focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-frog dark:hover:text-orchid'
