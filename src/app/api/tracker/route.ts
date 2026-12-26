import { createExercise } from '@/app/exercises/actions'
import {
  addExerciseToWorkout,
  addSet,
  finishWorkout,
  removeSet,
  saveNote,
  startWorkout,
  syncWithPlan,
  updateSet,
} from '@/app/tracker/actions'
import type { ActionResult } from '@/lib/types'

/** Pages from older versions call these by name, so keep the names and what they take. */
const ACTIONS = new Map<unknown, (...args: never[]) => Promise<ActionResult<unknown>>>(
  Object.entries({
    startWorkout,
    addSet,
    addExerciseToWorkout,
    updateSet,
    removeSet,
    syncWithPlan,
    saveNote,
    finishWorkout,
    createExercise,
  })
)

/** Runs a tracker action for a page that was open during an update; see `src/app/tracker/server.ts`. */
export async function POST(request: Request) {
  // JSON can't be sent from another site without our permission, so this also keeps other sites from using it.
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return Response.json({ ok: false, error: 'Invalid request.' }, { status: 415 })
  }
  const body = await request.json().catch(() => null)
  const action = ACTIONS.get(body?.action)
  if (!action || !Array.isArray(body.args)) {
    return Response.json({ ok: false, error: 'Invalid request.' }, { status: 400 })
  }
  // The actions check what they are given, as they do when called directly.
  const result = await action(...(body.args as never[]))
  return Response.json(result, { status: result.ok ? 200 : 400 })
}
