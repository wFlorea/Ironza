// A call to the server that breaks off, without signal for example, becomes an error to show. Uncaught, it would put the
// error page in place of the page and everything typed on it.
import { unstable_isUnrecognizedActionError as isUnrecognizedActionError, unstable_rethrow as rethrow } from 'next/navigation'
import type { ActionResult } from './types'

const NO_CONNECTION = 'Could not reach the server. Check your connection and try again.'

/** Whether an action threw because it's done and leaves for another page, as signing out does. */
function isLeaving(error: unknown): boolean {
  try {
    rethrow(error)
    return false
  } catch {
    return true
  }
}

/**
 * What to show for an action that threw instead of answering. Leaving for another page isn't a problem, so that is
 * thrown on, and so is the error of a page older than the server, which the error page reloads.
 */
export function callProblem(error: unknown): string {
  if (isLeaving(error) || isUnrecognizedActionError(error)) throw error
  console.error(error)
  // Browsers throw a TypeError for a request that couldn't be sent.
  return error instanceof TypeError ? NO_CONNECTION : 'Something went wrong. Try again, or reload the page if it keeps happening.'
}

/**
 * The answer of a server action; when the call itself fails, that comes back as a failure too. An action that leaves for
 * another page once it's done never answers: `onLeave` runs just before it goes.
 */
export async function attempt<T>(call: Promise<ActionResult<T>>, onLeave?: () => void): Promise<ActionResult<T>> {
  try {
    return await call
  } catch (error) {
    if (isLeaving(error)) onLeave?.()
    return { ok: false, error: callProblem(error) }
  }
}
