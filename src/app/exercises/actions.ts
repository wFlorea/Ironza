'use server'

import { revalidatePath } from 'next/cache'
import { setTracked } from '@/app/progress/actions'
import { saveRoutine } from '@/app/plan/actions'
import {
  MAX_CUSTOM_EXERCISES,
  MAX_WAITING_SUGGESTIONS,
  cleanExercise,
  findForEveryone,
  findOwn,
  isOwn,
  isSameName,
} from '@/lib/custom-exercises'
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
const tooManyWaiting = () =>
  fail(`You already have ${MAX_WAITING_SUGGESTIONS} suggestions waiting to be checked. You can still save it for yourself.`)

const nowEveryones = () => fail('This exercise is in everyone’s list now, so you can’t change it any more.')
/** Why an exercise can't be changed: it was accepted for everyone, or deleted on another device. */
const notYours = (id: string, custom: CustomExercise[]) =>
  custom.some((e) => e.id === id && e.shared) ? nowEveryones() : fail('This exercise is no longer in your list.')

const hasRoomForSuggestion = (custom: CustomExercise[]) =>
  custom.filter((e) => e.suggestion === 'waiting').length < MAX_WAITING_SUGGESTIONS

/** Nearly every page lists, names or counts exercises. */
const revalidateExercises = () => revalidatePath('/', 'layout')

/**
 * Adds an exercise of the user's own, and with `suggest` also sends it in for everyone's list. One they deleted earlier
 * comes back, with everything they logged for it.
 */
export async function createExercise(details: ExerciseDetails, suggest = false): Promise<ActionResult<CustomExercise>> {
  const clean = cleanExercise(details)
  if (typeof clean === 'string') return fail(clean)
  const suggests = suggest === true

  const [{ user, supabase }, custom] = await Promise.all([getSession(), getCustomExercises()])
  const everyones = findForEveryone(clean.name, custom)
  if (everyones) return nameTaken(everyones.name)

  const existing = findOwn(clean.name, custom)
  if (existing && !existing.deleted) {
    revalidateExercises()
    // The same exercise sent again, after an answer lost to a bad connection.
    const isRepeat =
      existing.muscle_group === clean.muscle_group &&
      existing.description === clean.description &&
      (existing.suggestion === 'waiting') === suggests
    return isRepeat ? ok(existing) : nameTaken(existing.name)
  }
  if (custom.filter(isOwn).length >= MAX_CUSTOM_EXERCISES) {
    return fail(`You can add up to ${MAX_CUSTOM_EXERCISES} exercises. Delete one you don’t use first.`)
  }
  if (suggests && !hasRoomForSuggestion(custom)) return tooManyWaiting()

  const row = { ...clean, suggested_at: suggests ? new Date().toISOString() : null }
  const { data, error } = await (
    existing
      ? supabase
          .from('custom_exercises')
          .update({ ...row, declined_at: null, deleted_at: null })
          .eq('id', existing.id)
          .eq('user_id', user.id)
      : supabase.from('custom_exercises').insert({ user_id: user.id, ...row })
  )
    .select(CUSTOM_EXERCISE_COLUMNS)
    .single()
  if (error?.code === UNIQUE_VIOLATION) return nameTaken(clean.name)
  if (error) return dbFail('createExercise', error, 'Could not add the exercise. Please try again.')

  revalidateExercises()
  return ok(toCustomExercise(data))
}

/** Changes an exercise of the user's own, also in the workouts they've already done, and suggests it or takes that back. */
export async function updateExercise(id: string, details: ExerciseDetails, suggest = false): Promise<ActionResult> {
  const clean = cleanExercise(details)
  if (typeof clean === 'string') return fail(clean)

  const [{ user, supabase }, custom] = await Promise.all([getSession(), getCustomExercises()])
  const current = custom.find((e) => e.id === id && isOwn(e))
  if (!current) return notYours(id, custom)
  // It can keep a name that everyone's list has gained since.
  const everyones = findForEveryone(clean.name, custom)
  if (everyones && !isSameName(clean.name, current.name)) return nameTaken(everyones.name)

  // One that was turned down isn't sent in again.
  const suggests = suggest === true && current.suggestion !== 'declined'
  const isNewSuggestion = suggests && current.suggestion !== 'waiting'
  if (isNewSuggestion && !hasRoomForSuggestion(custom)) return tooManyWaiting()
  const suggestion = isNewSuggestion ? { suggested_at: new Date().toISOString() } : suggests ? {} : { suggested_at: null }

  const { data, error } = await supabase
    .from('custom_exercises')
    .update({ ...clean, ...suggestion })
    .eq('id', current.id)
    .eq('user_id', user.id)
    .select('id')
  if (error?.code === UNIQUE_VIOLATION) return nameTaken(clean.name)
  if (error) return dbFail('updateExercise', error, 'Could not save the exercise. Please try again.')

  revalidateExercises()
  // Without a row left to change, it was accepted in the meantime.
  return data.length > 0 ? ok() : nowEveryones()
}

/** Takes an exercise out of the user's list, their routines and their pinned ones. Workouts they've done keep it. */
export async function deleteExercise(id: string): Promise<ActionResult> {
  const [{ user, supabase }, custom, templates, settings] = await Promise.all([
    getSession(),
    getCustomExercises(),
    getRoutineTemplates(),
    getUserSettings(),
  ])
  if (!custom.some((e) => e.id === id && !e.shared)) return notYours(id, custom)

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
    .update({ deleted_at: new Date().toISOString(), suggested_at: null })
    .eq('id', id)
    .eq('user_id', user.id)
  if (error) return dbFail('deleteExercise', error, 'Could not delete the exercise. Please try again.')

  revalidateExercises()
  return ok()
}
