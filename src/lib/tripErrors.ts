import type { PostgrestError } from '@supabase/supabase-js'
import { TimeoutError } from './timeout'
import { MSG } from './messages'

/** Turns a Supabase/network error from the trips code into a message for the user. */
export function authLikeMessage(err: unknown): string {
  if (err instanceof TimeoutError) return MSG.timeout
  if (err instanceof TypeError) return MSG.network
  const pg = err as Partial<PostgrestError> & { status?: number; statusCode?: string } | null
  // Missing table or function: the trips migrations haven't been run.
  if (pg?.code && ['42P01', '42883', 'PGRST202', 'PGRST205'].includes(pg.code)) return MSG.dbNotSetUp
  if (pg?.code === '42501') return "You don't have permission to change this trip."
  const code = pg?.code ?? pg?.statusCode ?? (pg?.status ? String(pg.status) : '')
  return code ? `${MSG.unknown} (${code})` : MSG.unknown
}
