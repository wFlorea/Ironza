import 'server-only'
import { cache } from 'react'
import { getExercise } from '@/lib/exercises-data'
import type { CustomExercise, Exercise, MuscleGroup } from '@/lib/types'
import { getSession } from './session'

export const CUSTOM_EXERCISE_COLUMNS = 'id, name, muscle_group, description, deleted_at'

interface CustomExerciseRow {
  id: string
  name: string
  /** The database only takes the app's muscle groups. */
  muscle_group: MuscleGroup
  description: string
  deleted_at: string | null
}

export function toCustomExercise({ deleted_at, ...exercise }: CustomExerciseRow): CustomExercise {
  return { ...exercise, deleted: deleted_at !== null }
}

/** The exercises the user added, oldest first. Includes the ones they deleted, which their past workouts still show. */
export const getCustomExercises = cache(async (): Promise<CustomExercise[]> => {
  const { user, supabase } = await getSession()
  const { data, error } = await supabase
    .from('custom_exercises')
    .select(CUSTOM_EXERCISE_COLUMNS)
    .eq('user_id', user.id)
    .order('created_at')
  if (error) throw new Error(`Could not load your own exercises: ${error.message}`)
  return data.map(toCustomExercise)
})

/** The exercise with this id, from the app's list or one of the user's own. Only the latter needs the database. */
export async function findExercise(id: unknown): Promise<Exercise | undefined> {
  if (typeof id !== 'string') return undefined
  return getExercise(id, []) ?? getExercise(id, await getCustomExercises())
}
