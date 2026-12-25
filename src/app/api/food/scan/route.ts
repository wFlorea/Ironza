import { fail, ok } from '@/lib/data/action-result'
import { canScanMeals, scanMeal } from '@/lib/data/meal-scan'
import { hasPro } from '@/lib/data/pro'
import { hasPhotoConsent } from '@/lib/legal'
import { MAX_SCANS_PER_DAY, MAX_SCAN_NOTE_LENGTH, MAX_STRONG_SCANS_PER_MONTH, checkWeight, isScanPhoto } from '@/lib/meal-scan'
import type { ActionResult, ScannedFood } from '@/lib/types'
import { createAdminClient } from '@/utils/supabase/admin'
import { getAuthUser } from '@/utils/supabase/auth-user'

/** In seconds: two tries of the AI service (see `scanMeal`), and some room. */
export const maxDuration = 60

const answer = (result: ActionResult<ScannedFood[]>, status = 200) => Response.json(result, { status })

/**
 * Finds the foods in a meal photo (Pro). A route rather than a server action: those run one at a time, so a scan would
 * hold up everything else the user does in the meantime. The photo is passed on and never stored.
 */
export async function POST(request: Request) {
  // JSON can't be sent from another site without our permission, so this also keeps other sites from using it.
  if (!request.headers.get('content-type')?.startsWith('application/json')) return answer(fail('Invalid request.'), 415)
  const user = await getAuthUser()
  if (!user) return answer(fail('Sign in again to scan photos.'), 401)
  if (!(await hasPro())) return answer(fail('Photo scanning is part of Pro.'), 403)
  if (!hasPhotoConsent(user.user_metadata)) return answer(fail('Agree to how your photos are used first.'), 403)

  const body = await request.json().catch(() => null)
  const photo: unknown = body?.photo
  const note = typeof body?.note === 'string' ? body.note.trim() : ''
  if (!isScanPhoto(photo)) return answer(fail("That photo couldn't be read. Try another one."), 400)
  if (note.length > MAX_SCAN_NOTE_LENGTH) return answer(fail(`Keep the note under ${MAX_SCAN_NOTE_LENGTH} characters.`), 400)

  const weight = checkWeight(body?.weight)
  if (weight === undefined) return answer(fail('Enter the weight in grams, like 450, or leave it empty.'), 400)

  if (!canScanMeals()) {
    console.error('meal scan: ANTHROPIC_API_KEY is not set.')
    return answer(fail("Photo scanning isn't set up yet."), 503)
  }

  const admin = createAdminClient()
  const { data: scanId, error } = await admin.rpc('start_meal_scan', { p_user_id: user.id, p_limit: MAX_SCANS_PER_DAY })
  if (error) {
    console.error('meal scan:', error.message)
    return answer(fail('Could not start the scan. Please try again.'), 500)
  }
  if (!scanId) return answer(fail(`You've used your ${MAX_SCANS_PER_DAY} scans for the last 24 hours. Try again later, or search for the foods.`), 429)

  let strong = false
  if (weight !== null) {
    const { data, error: strongError } = await admin.rpc('use_strong_model', { p_scan_id: scanId, p_limit: MAX_STRONG_SCANS_PER_MONTH })
    // The usual model does it too, so this is no reason to stop.
    if (strongError) console.error('meal scan:', strongError.message)
    strong = data === true
  }

  try {
    const foods = await scanMeal(photo, note, weight, strong)
    if (!foods) return answer(fail("The scan didn't work out. Try another photo."), 502)
    if (foods.length === 0) return answer(fail("No food found in this photo. Try one from above, with the whole plate in it."), 422)
    return answer(ok(foods))
  } catch (scanError) {
    // Including a wrong key or an account out of credit, which only the log should say.
    console.error('meal scan:', scanError instanceof Error ? scanError.message : scanError)
    // It never ran, so it doesn't count.
    const { error: undoError } = await admin.from('meal_scans').delete().eq('id', scanId)
    if (undoError) console.error('meal scan:', undoError.message)
    return answer(fail("Photo scanning isn't available right now. Try again in a bit, or search for the foods."), 502)
  }
}
