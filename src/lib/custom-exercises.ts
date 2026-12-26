// Exercises people add themselves, next to the app's own list in exercises-data.ts. They can suggest one for everyone:
// once it's accepted on the review page, it joins everyone's list.

import { EXERCISES, isMuscleGroup } from './exercises-data'
import type { CustomExercise, Exercise, ExerciseDetails } from './types'

/** Exercises of their own one person can have in their list. */
export const MAX_CUSTOM_EXERCISES = 100
/** Suggestions one person can have waiting to be checked at once. */
export const MAX_WAITING_SUGGESTIONS = 10
export const MAX_EXERCISE_NAME_LENGTH = 50
export const MAX_EXERCISE_DESCRIPTION_LENGTH = 300

export const isSameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** Whether an exercise is in the user's list as one of their own, which they can change. */
export const isOwn = (exercise: CustomExercise) => !exercise.shared && !exercise.deleted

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

/** The user's own exercise with this name: the one in their list, or else the newest one they deleted. */
export function findOwn(name: string, custom: CustomExercise[]): CustomExercise | undefined {
  const named = custom.filter((e) => !e.shared && isSameName(e.name, name))
  return named.find((e) => !e.deleted) ?? named.at(-1)
}

/** The exercise with this name in everyone's list: the app's own exercises and the accepted ones. */
export function findForEveryone(name: string, custom: CustomExercise[]): Exercise | undefined {
  return [...EXERCISES, ...custom.filter((e) => e.shared)].find((e) => isSameName(e.name, name))
}
