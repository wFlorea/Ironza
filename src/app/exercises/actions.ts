'use server'

import { revalidatePath } from 'next/cache'
import { setTracked } from '@/app/progress/actions'
import { saveRoutine } from '@/app/plan/actions'
import { MAX_CUSTOM_EXERCISES, cleanExercise, findBuiltIn, findByName, isSameName } from '@/lib/custom-exercises'
import { WORKOUT_SPLIT_OPTIONS } from '@/lib/splits'
import { dbFail, fail, ok } from '@/lib/data/action-result'
import { CUSTOM_EXERCISE_COLUMNS, getCustomExercises, toCustomExercise } from '@/lib/data/exercises'
import { getRoutineTemplates } from '@/lib/data/plans'
import { getSession } from '@/lib/data/session'
import { getUserSettings } from '@/lib/data/settings'
import type { ActionResult, CustomExercise, ExerciseDetails } from '@/lib/types'

/** Postgres' error code for a duplicate key. */
const UNIQUE_VIOLATION = '23505'

const nameTaken = (name: string) => fail(`There’s already an exercise called ${name}.`)

/** Every page that lists or names exercises. */
function revalidateExercises() {
  revalidatePath('/exercises')
  revalidatePath('/plan')
  revalidatePath('/tracker')
  revalidatePath('/progress')
  revalidatePath('/dashboard')
}

/** Adds an exercise of the user's own. One they deleted earlier comes back, with everything they logged for it. */
export async function createExercise(details: ExerciseDetails): Promise<ActionResult<CustomExercise>> {
  const clean = cleanExercise(details)
  if (typeof clean === 'string') return fail(clean)
  const builtIn = findBuiltIn(clean.name)
  if (builtIn) return nameTaken(builtIn.name)

  const [{ user, supabase }, custom] = await Promise.all([getSession(), getCustomExercises()])
  const existing = findByName(clean.name, custom)
  if (existing && !existing.deleted) {
    revalidateExercises()
    // The same exercise sent again, after an answer lost to a bad connection.
    const isRepeat = existing.muscle_group === clean.muscle_group && existing.description === clean.description
    return isRepeat ? ok(existing) : nameTaken(existing.name)
  }
  if (custom.filter((e) => !e.deleted).length >= MAX_CUSTOM_EXERCISES) {
    return fail(`You can add up to ${MAX_CUSTOM_EXERCISES} exercises. Delete one you don’t use first.`)
  }

  const { data, error } = await (
    existing
      ? supabase.from('custom_exercises').update({ ...clean, deleted_at: null }).eq('id', existing.id).eq('user_id', user.id)
      : supabase.from('custom_exercises').insert({ user_id: user.id, ...clean })
  )
    .select(CUSTOM_EXERCISE_COLUMNS)
    .single()
  if (error?.code === UNIQUE_VIOLATION) return nameTaken(clean.name)
  if (error) return dbFail('createExercise', error, 'Could not add the exercise. Please try again.')

  revalidateExercises()
  return ok(toCustomExercise(data))
}

/** Changes an exercise of the user's own, also in the workouts they've already done. */
export async function updateExercise(id: string, details: ExerciseDetails): Promise<ActionResult> {
  const clean = cleanExercise(details)
  if (typeof clean === 'string') return fail(clean)

  const [{ user, supabase }, custom] = await Promise.all([getSession(), getCustomExercises()])
  const current = custom.find((e) => e.id === id && !e.deleted)
  if (!current) return fail('This exercise is no longer in your list.')
  // It can keep a name that the app's own list has gained since.
  const builtIn = findBuiltIn(clean.name)
  if (builtIn && !isSameName(clean.name, current.name)) return nameTaken(builtIn.name)

  const { error } = await supabase.from('custom_exercises').update(clean).eq('id', current.id).eq('user_id', user.id)
  if (error?.code === UNIQUE_VIOLATION) return nameTaken(clean.name)
  if (error) return dbFail('updateExercise', error, 'Could not save the exercise. Please try again.')

  revalidateExercises()
  return ok()
}

/** Takes an exercise out of the user's list, their routines and their pinned ones. Workouts they've done keep it. */
export async function deleteExercise(id: string): Promise<ActionResult> {
  const [{ user, supabase }, custom, templates, settings] = await Promise.all([
    getSession(),
    getCustomExercises(),
    getRoutineTemplates(),
    getUserSettings(),
  ])
  if (!custom.some((e) => e.id === id)) return fail('Unknown exercise.')

  // The same way as in Plan, so a workout that has already started follows its routine here too.
  for (const { id: split } of WORKOUT_SPLIT_OPTIONS) {
    const items = templates[split] ?? []
    const rest = items.filter((item) => item.exerciseId !== id)
    if (rest.length === items.length) continue
    const result = await saveRoutine(split, rest)
    if (!result.ok) return result
  }
  if (settings.trackedExerciseIds.includes(id)) {
    const result = await setTracked(id, false)
    if (!result.ok) return result
  }

  const { error } = await supabase
    .from('custom_exercises')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)
  if (error) return dbFail('deleteExercise', error, 'Could not delete the exercise. Please try again.')

  revalidateExercises()
  return ok()
}
