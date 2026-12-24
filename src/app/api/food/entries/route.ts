import { addFoodEntries } from '@/app/food/actions'

/**
 * Logs several foods at once, for the photo scan. A route because its address stays the same: after an update, a page
 * that was already open can't call server actions any more, and reloading it would lose the foods being checked.
 */
export async function POST(request: Request) {
  // JSON can't be sent from another site without our permission, so this also keeps other sites from using it.
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return Response.json({ ok: false, error: 'Invalid request.' }, { status: 415 })
  }
  const body = await request.json().catch(() => null)
  const result = await addFoodEntries(body?.date, body?.meal, body?.foods)
  return Response.json(result, { status: result.ok ? 200 : 400 })
}
