'use server'

import { revalidatePath } from 'next/cache'
import { saveNote } from '@/app/tracker/actions'
import { getExercise } from '@/lib/exercises-data'
import { checkWorkoutEdits, isPastDay } from '@/lib/past-workouts'
import { resolveItems } from '@/lib/routines'
import { isValidSetCount } from '@/lib/sets'
import { dbFail, fail, ok } from '@/lib/data/action-result'
import { getCustomExercises } from '@/lib/data/exercises'
import { getSession, getToday } from '@/lib/data/session'
import { seedSets, toWorkoutSet } from '@/lib/data/workouts'
import type { ActionResult, CustomExercise, IsoDate, RoutineItem, WorkoutEdits, WorkoutSet } from '@/lib/types'

/** More exercises than any routine has. */
const MAX_NEW_EXERCISES = 50
const NOT_OVER = 'Only workouts from before today can be changed here.'
const SAVE_ERROR = 'Could not save the workout. Please try again.'

/**
 * Sets to add these exercises to the workout of `date` with. They start from what was lifted the time before that, ticked
 * off, and aren't kept until the workout is saved.
 */
export async function draftSets(date: IsoDate, items: RoutineItem[]): Promise<ActionResult<WorkoutSet[]>> {
  if (!isPastDay(date, await getToday())) return fail(NOT_OVER)
  if (!Array.isArray(items) || items.length > MAX_NEW_EXERCISES || !items.every((item) => isValidSetCount(item?.sets))) {
    return fail('Unknown exercises.')
  }
  const rows = await seedSets('', resolveItems(items, await getCustomExercises()), date)
  return ok(rows.map((row) => toWorkoutSet({ ...row, id: crypto.randomUUID(), is_completed: true })))
}

/** Saves what changed in the workout of a day that's over, or adds one to a day without. Safe to send twice. */
export async function saveWorkout(date: IsoDate, edits: WorkoutEdits): Promise<ActionResult> {
  if (!isPastDay(date, await getToday())) return fail(NOT_OVER)
  const clean = checkWorkoutEdits(edits)
  if (typeof clean === 'string') return fail(clean)

  const [{ user, supabase }, custom] = await Promise.all([getSession(), getCustomExercises()])
  const { data: saved, error: readError } = await supabase
    .from('workout_logs')
    .select('id, split, workout_sets(id, exercise_id, exercise_name)')
    .eq('user_id', user.id)
    .eq('date', date)
    .maybeSingle()
  if (readError) return dbFail('saveWorkout', readError, SAVE_ERROR)

  const savedSets = new Map(saved?.workout_sets.map((set) => [set.id, set]))
  const sets = []
  for (const { id, exercise_id, set_number, actual_reps, actual_weight, is_completed } of clean.sets) {
    const exercise = savedSets.get(id) ?? toSetExercise(exercise_id, custom)
    if (!exercise) return fail('Unknown exercise.')
    sets.push({ ...exercise, id, set_number, actual_reps, actual_weight, is_completed })
  }

  // Everything that shows workouts, from the streak to the personal bests. Asked for up front, so it also happens when
  // only part of the changes can be saved.
  revalidatePath('/', 'layout')

  let logId: string = saved?.id
  if (!saved) {
    const { data: log, error } = await supabase
      .from('workout_logs')
      .insert({ user_id: user.id, date, split: clean.split })
      .select('id')
      .single()
    if (error) return dbFail('saveWorkout', error, SAVE_ERROR)
    logId = log.id
  }

  if (sets.length > 0) {
    const { error } = await supabase.from('workout_sets').upsert(sets.map((set) => ({ ...set, workout_log_id: logId })))
    if (error) {
      // A workout without sets would count as missed.
      if (!saved) await supabase.from('workout_logs').delete().eq('id', logId)
      return dbFail('saveWorkout', error, SAVE_ERROR)
    }
  }
  if (clean.deletedSetIds.length > 0) {
    const { error } = await supabase
      .from('workout_sets')
      .delete()
      .eq('workout_log_id', logId)
      .in('id', clean.deletedSetIds)
    if (error) return dbFail('saveWorkout', error, SAVE_ERROR)
  }
  for (const [exerciseId, note] of Object.entries(clean.notes)) {
    const result = await saveNote(logId, exerciseId, note)
    if (!result.ok) return result
  }
  if (saved && saved.split !== clean.split) {
    const { error } = await supabase.from('workout_logs').update({ split: clean.split }).eq('id', logId)
    if (error) return dbFail('saveWorkout', error, SAVE_ERROR)
  }
  return ok()
}

function toSetExercise(exerciseId: string, custom: CustomExercise[]) {
  const exercise = getExercise(exerciseId, custom)
  return exercise && { exercise_id: exercise.id, exercise_name: exercise.name }
}

/** Deletes the workout of a day that's over with its sets and notes. The day follows the repeating week again. */
export async function deleteWorkout(date: IsoDate): Promise<ActionResult> {
  if (!isPastDay(date, await getToday())) return fail(NOT_OVER)

  const { user, supabase } = await getSession()
  const { error } = await supabase.from('workout_logs').delete().eq('user_id', user.id).eq('date', date)
  if (error) return dbFail('deleteWorkout', error, 'Could not delete the workout. Please try again.')

  revalidatePath('/', 'layout')
  return ok()
}
