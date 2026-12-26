// Defaults and limits for logged sets, shared by the tracker screen and its server actions.

import type { RestSeconds, SetPatch, SetValues, WeightUnit, WorkoutSet } from './types'
import { toKg } from './units'

export const DEFAULT_SETS_PER_EXERCISE = 3
export const MIN_SETS_PER_EXERCISE = 1
export const MAX_SETS_PER_EXERCISE = 5
export const DEFAULT_REPS = 10
export const MAX_REPS = 1000
export const MAX_WEIGHT_KG = 1000

export function isValidSetCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= MIN_SETS_PER_EXERCISE && (value as number) <= MAX_SETS_PER_EXERCISE
}

/** What's typed into a set as the number to keep: within the limits, and a weight in kg. An empty field is 0. */
export function readSetValue(field: keyof SetValues, input: string, unit: WeightUnit): number {
  const isWeight = field === 'actual_weight'
  const typed = isWeight ? Math.round(toKg(parseFloat(input), unit) * 100) / 100 : parseInt(input, 10)
  return Number.isFinite(typed) ? Math.min(Math.max(typed, 0), isWeight ? MAX_WEIGHT_KG : MAX_REPS) : 0
}

/** Checks a change to a set that was sent to the server. Returns it ready to save, or what's wrong with it. */
export function checkSetPatch(patch: SetPatch): SetPatch | string {
  const clean: SetPatch = {}
  if (patch.actual_reps !== undefined) {
    const reps = patch.actual_reps
    if (!Number.isInteger(reps) || reps < 0 || reps > MAX_REPS) return `Reps must be a whole number from 0 to ${MAX_REPS}.`
    clean.actual_reps = reps
  }
  if (patch.actual_weight !== undefined) {
    const weight = patch.actual_weight
    if (!Number.isFinite(weight) || weight < 0 || weight > MAX_WEIGHT_KG) return `Weight must be between 0 and ${MAX_WEIGHT_KG} kg.`
    clean.actual_weight = Math.round(weight * 100) / 100
  }
  if (patch.is_completed !== undefined) {
    if (typeof patch.is_completed !== 'boolean') return 'Invalid value.'
    clean.is_completed = patch.is_completed
  }
  return Object.keys(clean).length > 0 ? clean : 'Nothing to save.'
}

/** Numbers an exercise's sets 1, 2, 3… in the order they are listed. */
export function renumber(sets: WorkoutSet[], exerciseId: string): WorkoutSet[] {
  let number = 0
  return sets.map((s) => (s.exercise_id === exerciseId ? { ...s, set_number: ++number } : s))
}

/**
 * The sets that take over what's typed into `set`: the ones right after it in the same exercise that still hold the
 * same value, up to the first that has its own or is settled, which a ticked-off set is unless `isSettled` says otherwise.
 */
export function setsToFill(
  sets: WorkoutSet[],
  set: WorkoutSet,
  field: keyof SetValues,
  isSettled = (s: WorkoutSet) => s.is_completed
): WorkoutSet[] {
  const later = sets
    .filter((s) => s.exercise_id === set.exercise_id && s.set_number > set.set_number)
    .sort((a, b) => a.set_number - b.set_number)
  const end = later.findIndex((s) => isSettled(s) || s[field] !== set[field])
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
