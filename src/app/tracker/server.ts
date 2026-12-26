// The tracker's calls to the server. They are server actions, whose addresses change with every release, so a page left
// open during an update can't call them any more. The call then goes through `/api/tracker`, whose address stays the same:
// reloading instead would lose the rest timer in the middle of a workout.

import { unstable_isUnrecognizedActionError as isUnrecognizedActionError } from 'next/navigation'
import { createExercise as createExerciseAction } from '@/app/exercises/actions'
import * as actions from './actions'

type ActionName = keyof typeof actions | 'createExercise'

let outdated = false

/** True once the server turned out to run a newer version than this page. */
export const isOutdated = () => outdated

function lasting<Args extends unknown[], Result>(name: ActionName, action: (...args: Args) => Promise<Result>) {
  return async (...args: Args): Promise<Result> => {
    if (!outdated) {
      try {
        return await action(...args)
      } catch (error) {
        // Anything else, such as no connection, is up to the caller. An unrecognized action never ran, so it can be sent again.
        if (!isUnrecognizedActionError(error)) throw error
        outdated = true
      }
    }
    const response = await fetch('/api/tracker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: name, args }),
    })
    return response.json()
  }
}

export const startWorkout = lasting('startWorkout', actions.startWorkout)
export const addSet = lasting('addSet', actions.addSet)
export const addExerciseToWorkout = lasting('addExerciseToWorkout', actions.addExerciseToWorkout)
export const updateSet = lasting('updateSet', actions.updateSet)
export const removeSet = lasting('removeSet', actions.removeSet)
export const syncWithPlan = lasting('syncWithPlan', actions.syncWithPlan)
export const saveNote = lasting('saveNote', actions.saveNote)
export const finishWorkout = lasting('finishWorkout', actions.finishWorkout)
export const createExercise = lasting('createExercise', createExerciseAction)
