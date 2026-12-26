import 'server-only'
import { HEALTH_CONSENT_KEY, hasHealthConsent, type ConsentKey } from '@/lib/legal'
import type { AuthUser } from '@/utils/supabase/auth-user'
import type { createClient } from '@/utils/supabase/server'
import { dbFail, fail } from './action-result'
import { updateAccount } from './session'

type Supabase = Awaited<ReturnType<typeof createClient>>

/** Saves when the user gave a consent, or clears it (`null`); answers with any error. */
export function setConsent(supabase: Supabase, key: ConsentKey, consentedAt: string | null) {
  return updateAccount(supabase, { [key]: consentedAt })
}

/**
 * Before saving body details: null when the user has consented, now (`given`) or earlier; otherwise the failure to
 * answer with.
 */
export async function requireHealthConsent({ user, supabase }: { user: AuthUser; supabase: Supabase }, given: unknown) {
  if (hasHealthConsent(user.user_metadata)) return null
  if (given !== true) return fail('Tick the box to agree that we can keep your body details.')
  const error = await setConsent(supabase, HEALTH_CONSENT_KEY, new Date().toISOString())
  return error ? dbFail('requireHealthConsent', error, 'Could not save your consent. Please try again.') : null
}
