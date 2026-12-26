// Exercises people add themselves, next to the app's own list in exercises-data.ts.

import { EXERCISES, isMuscleGroup } from './exercises-data'
import type { CustomExercise, Exercise, ExerciseDetails } from './types'

/** Exercises of their own one person can have in their list. */
export const MAX_CUSTOM_EXERCISES = 100
export const MAX_EXERCISE_NAME_LENGTH = 50
export const MAX_EXERCISE_DESCRIPTION_LENGTH = 300

export const isSameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** The exercise as it's stored (without stray spaces), or what's wrong with it. */
export function cleanExercise(details: ExerciseDetails): ExerciseDetails | string {
  if (typeof details !== 'object' || details === null) return 'Invalid exercise.'
  const name = typeof details.name === 'string' ? details.name.trim().replace(/\s+/g, ' ') : ''
  if (!name) return 'Give the exercise a name.'
  if (name.length > MAX_EXERCISE_NAME_LENGTH) return `Keep the name under ${MAX_EXERCISE_NAME_LENGTH} characters.`
  if (!isMuscleGroup(details.muscle_group)) return 'Pick the muscle it trains most.'
  const description = typeof details.description === 'string' ? details.description.trim() : ''
  if (description.length > MAX_EXERCISE_DESCRIPTION_LENGTH) {
    return `Keep the description under ${MAX_EXERCISE_DESCRIPTION_LENGTH} characters.`
  }
  return { name, muscle_group: details.muscle_group, description }
}

/** The user's exercise with this name: the one in their list, or else the newest one they deleted. */
export function findByName(name: string, custom: CustomExercise[]): CustomExercise | undefined {
  const named = custom.filter((e) => isSameName(e.name, name))
  return named.find((e) => !e.deleted) ?? named.at(-1)
}

/** The exercise with this name in the app's own list. */
export function findBuiltIn(name: string): Exercise | undefined {
  return EXERCISES.find((e) => isSameName(e.name, name))
}
