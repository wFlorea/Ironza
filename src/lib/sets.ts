// Defaults and limits for logged sets, shared by the tracker screen and its server actions.

import type { RestSeconds, SetValues, WorkoutSet } from './types'

export const DEFAULT_SETS_PER_EXERCISE = 3
export const MIN_SETS_PER_EXERCISE = 1
export const MAX_SETS_PER_EXERCISE = 5
export const DEFAULT_REPS = 10
export const MAX_REPS = 1000
export const MAX_WEIGHT_KG = 1000

export function isValidSetCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= MIN_SETS_PER_EXERCISE && (value as number) <= MAX_SETS_PER_EXERCISE
}

/**
 * The sets that take over what's typed into `set`: the ones right after it in the same exercise that still hold the
 * same value, up to the first that is ticked off or has its own.
 */
export function setsToFill(sets: WorkoutSet[], set: WorkoutSet, field: keyof SetValues): WorkoutSet[] {
  const later = sets
    .filter((s) => s.exercise_id === set.exercise_id && s.set_number > set.set_number)
    .sort((a, b) => a.set_number - b.set_number)
  const end = later.findIndex((s) => s.is_completed || s[field] !== set[field])
  return end === -1 ? later : later.slice(0, end)
}

/** The rest timer lengths to pick from in Settings. */
export const REST_TIMER_OPTIONS: readonly RestSeconds[] = [60, 90, 120, 180]
export const DEFAULT_REST_SECONDS: RestSeconds = 90

export function isRestSeconds(value: unknown): value is RestSeconds {
  return REST_TIMER_OPTIONS.includes(value as RestSeconds)
}

/** Above this many reps a one-rep max estimate is too rough to show. */
export const ONE_REP_MAX_REPS = 12

/**
 * The weight a set suggests you could lift once (Epley formula), to the nearest 0.5 kg; null for bodyweight sets and
 * sets of more than 12 reps.
 */
export function estimateOneRepMax(weight: number, reps: number): number | null {
  if (weight <= 0 || !Number.isInteger(reps) || reps < 1 || reps > ONE_REP_MAX_REPS) return null
  return reps === 1 ? weight : Math.round(weight * (1 + reps / 30) * 2) / 2
}
