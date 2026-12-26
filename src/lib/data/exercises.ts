import 'server-only'
import { cache } from 'react'
import { getExercise } from '@/lib/exercises-data'
import type { CustomExercise, Exercise, ExerciseSuggestion } from '@/lib/types'
import { createAdminClient } from '@/utils/supabase/admin'
import { getSession } from './session'

const EXERCISE_COLUMNS = 'id, name, muscle_group, description'
export const CUSTOM_EXERCISE_COLUMNS = `${EXERCISE_COLUMNS}, suggested_at, declined_at, deleted_at`

/** One of the user's own. The database only takes the app's muscle groups. */
type CustomExerciseRow = Exercise & { suggested_at: string | null; declined_at: string | null; deleted_at: string | null }

export function toCustomExercise({ suggested_at, declined_at, deleted_at, ...exercise }: CustomExerciseRow): CustomExercise {
  return {
    ...exercise,
    shared: false,
    suggestion: suggested_at ? 'waiting' : declined_at ? 'declined' : null,
    deleted: deleted_at !== null,
  }
}

/**
 * The exercises that aren't in the app's own list: the user's, oldest first, and then the accepted ones that everyone has.
 * Includes the ones the user deleted, which their past workouts still show.
 */
export const getCustomExercises = cache(async (): Promise<CustomExercise[]> => {
  const { user, supabase } = await getSession()
  const [own, shared] = await Promise.all([
    supabase
      .from('custom_exercises')
      .select(CUSTOM_EXERCISE_COLUMNS)
      .eq('user_id', user.id)
      .order('created_at')
      .returns<CustomExerciseRow[]>(),
    supabase.from('shared_exercises').select(EXERCISE_COLUMNS).order('created_at').returns<Exercise[]>(),
  ])
  const error = own.error ?? shared.error
  if (error) throw new Error(`Could not load the added exercises: ${error.message}`)

  const accepted = shared.data!.map((exercise) => ({ ...exercise, shared: true, suggestion: null, deleted: false }))
  // An exercise is in both places for a moment while it's being accepted.
  const isAccepted = ({ id }: Exercise) => accepted.some((e) => e.id === id)
  return [...own.data!.map(toCustomExercise).filter((e) => !isAccepted(e)), ...accepted]
})

/** The exercise with this id, from the app's list or one that was added. Only the latter needs the database. */
export async function findExercise(id: unknown): Promise<Exercise | undefined> {
  if (typeof id !== 'string') return undefined
  return getExercise(id, []) ?? getExercise(id, await getCustomExercises())
}

/** The exercises people suggested for everyone that are still to be checked, oldest first. For the review page. */
export async function getExerciseSuggestions(): Promise<ExerciseSuggestion[]> {
  const { data, error } = await createAdminClient()
    .from('custom_exercises')
    .select(`${EXERCISE_COLUMNS}, suggested_at`)
    .not('suggested_at', 'is', null)
    .order('suggested_at')
    .returns<(Exercise & { suggested_at: string })[]>()
  if (error) throw new Error(`getExerciseSuggestions: ${error.message}`)
  return data.map(({ suggested_at, ...exercise }) => ({ ...exercise, suggestedAt: suggested_at }))
}

/** How many suggestions are waiting. A failure counts as none, so it can't break the page showing it. */
export async function countExerciseSuggestions(): Promise<number> {
  try {
    const { count, error } = await createAdminClient()
      .from('custom_exercises')
      .select('id', { count: 'exact', head: true })
      .not('suggested_at', 'is', null)
    if (error) throw new Error(error.message)
    return count ?? 0
  } catch (error) {
    console.error('countExerciseSuggestions:', error)
    return 0
  }
}
