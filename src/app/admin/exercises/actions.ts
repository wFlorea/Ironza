'use server'

import { revalidatePath } from 'next/cache'
import { cleanExercise, findForEveryone } from '@/lib/custom-exercises'
import { dbFail, fail, ok } from '@/lib/data/action-result'
import { requireAdmin } from '@/lib/data/products'
import type { ActionResult, ExerciseDetails } from '@/lib/types'
import { createAdminClient } from '@/utils/supabase/admin'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** Postgres' error code for a duplicate key. */
const UNIQUE_VIOLATION = '23505'

const ALREADY_CHECKED = 'That exercise isn’t waiting any more: it was checked already, or taken back.'
const nameTaken = (name: string) => fail(`There’s already an exercise called ${name}. Turn this one down, or change its name.`)

/** Every page shows exercises, and the review page and the profile show how many are waiting. */
const revalidateExercises = () => revalidatePath('/', 'layout')

/**
 * Puts a suggested exercise in everyone's list, with any corrections. It keeps its id, so whoever suggested it keeps it in
 * their routines and workouts, but nothing says who that was.
 */
export async function acceptExercise(id: string, details: ExerciseDetails): Promise<ActionResult> {
  await requireAdmin()
  if (typeof id !== 'string' || !UUID.test(id)) return fail('Invalid exercise.')
  const exercise = cleanExercise(details)
  if (typeof exercise === 'string') return fail(exercise)
  const builtIn = findForEveryone(exercise.name, [])
  if (builtIn) return nameTaken(builtIn.name)

  const admin = createAdminClient()
  const { data: suggestion, error: readError } = await admin
    .from('custom_exercises')
    .select('id')
    .eq('id', id)
    .not('suggested_at', 'is', null)
    .maybeSingle()
  if (readError) return dbFail('acceptExercise', readError)
  if (!suggestion) return fail(ALREADY_CHECKED)

  // First here and only then gone there, so it can't get lost in between. A second try writes over the first.
  const { error } = await admin.from('shared_exercises').upsert({ id, ...exercise })
  if (error?.code === UNIQUE_VIOLATION) return nameTaken(exercise.name)
  if (error) return dbFail('acceptExercise', error, 'Could not save the exercise. Please try again.')

  const { error: clearError } = await admin.from('custom_exercises').delete().eq('id', id)
  if (clearError) return dbFail('acceptExercise', clearError, 'It’s in everyone’s list, but still in this one too. Please accept it again.')

  revalidateExercises()
  return ok()
}

/** Turns a suggestion down. It stays in the list of whoever suggested it, for themselves. */
export async function declineExercise(id: string): Promise<ActionResult> {
  await requireAdmin()
  if (typeof id !== 'string' || !UUID.test(id)) return fail('Invalid exercise.')

  const { data, error } = await createAdminClient()
    .from('custom_exercises')
    .update({ suggested_at: null, declined_at: new Date().toISOString() })
    .eq('id', id)
    .not('suggested_at', 'is', null)
    .select('id')
  if (error) return dbFail('declineExercise', error, 'Could not turn it down. Please try again.')
  if (data.length === 0) return fail(ALREADY_CHECKED)

  revalidateExercises()
  return ok()
}
