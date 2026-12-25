import type { ActionResult } from '@/lib/types'

export function ok(): ActionResult
export function ok<T>(data: T): ActionResult<T>
export function ok<T>(data?: T): ActionResult<T | undefined> {
  return { ok: true, data }
}

export function fail(error: string): { ok: false; error: string } {
  return { ok: false, error }
}

/**
 * PostgREST couldn't reach the database (PGRST000 to 003) or the sign-in token had just run out (301, 303). From Postgres:
 * a lost connection (08), a clash with another change (40, 55P03), too busy or full (53), stopped halfway (57) and
 * read-only (25006).
 */
const TEMPORARY_CODES = /^(PGRST00[0-3]|PGRST30[13]|(08|40|53|57)...|55P03|25006)$/

/** Whether the call failed because of the moment, not because of what it asked for. A request that never got an answer has no code. */
function isTemporary({ code }: { code?: string }): boolean {
  return !code || TEMPORARY_CODES.test(code)
}

/** Logs the database error for the server and returns a message that is safe to show. */
export function dbFail(
  context: string,
  error: { message: string; code?: string },
  message = 'Something went wrong. Please try again.'
): { ok: false; error: string; temporary?: true } {
  console.error(`${context}:`, error.message)
  return isTemporary(error) ? { ...fail(message), temporary: true } : fail(message)
}
