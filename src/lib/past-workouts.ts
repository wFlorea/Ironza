// Looking back at a workout, correcting it, or adding one that was forgotten, once its day is over.

import { isIsoDate } from './date'
import { checkSetPatch } from './sets'
import { isSplitType } from './splits'
import type { IsoDate, WorkoutDraft, WorkoutEdits, WorkoutSet } from './types'

/** Far back enough for anyone, without a mistyped year ending up in the history. */
const FIRST_DAY: IsoDate = '2000-01-01'
/** Far more than anyone does in one workout. */
const MAX_SETS = 200
const MAX_NOTES = 100

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Whether `date` is a day whose workout is over; today's is in the tracker. */
export function isPastDay(date: unknown, today: IsoDate): date is IsoDate {
  return isIsoDate(date) && date >= FIRST_DAY && date < today
}

const isSameSet = (a: WorkoutSet, b: WorkoutSet) =>
  a.set_number === b.set_number &&
  a.actual_reps === b.actual_reps &&
  a.actual_weight === b.actual_weight &&
  a.is_completed === b.is_completed

/**
 * What changed from `saved` to `edited`; null when nothing did. Only this is sent, so sets that another phone adds in the
 * meantime stay.
 */
export function workoutEdits(saved: WorkoutDraft, edited: WorkoutDraft): WorkoutEdits | null {
  const savedSets = new Map(saved.sets.map((set) => [set.id, set]))
  const keptIds = new Set(edited.sets.map((set) => set.id))
  const noteOf = (draft: WorkoutDraft, exerciseId: string) => (draft.notes[exerciseId] ?? '').trim()

  const sets = edited.sets.filter((set) => !savedSets.has(set.id) || !isSameSet(savedSets.get(set.id)!, set))
  const deletedSetIds = saved.sets.map((set) => set.id).filter((id) => !keptIds.has(id))
  const notes = Object.fromEntries(
    Object.keys({ ...saved.notes, ...edited.notes })
      .filter((id) => noteOf(edited, id) !== noteOf(saved, id))
      .map((id) => [id, noteOf(edited, id)])
  )

  const unchanged =
    edited.split === saved.split && sets.length === 0 && deletedSetIds.length === 0 && Object.keys(notes).length === 0
  return unchanged ? null : { split: edited.split, sets, deletedSetIds, notes }
}

/** Checks edits that were sent to the server. Returns them ready to save, or what's wrong with them. */
export function checkWorkoutEdits(edits: WorkoutEdits): WorkoutEdits | string {
  const { split, sets, deletedSetIds, notes } = edits ?? {}
  if (!isSplitType(split)) return 'Unknown workout type.'
  if (!Array.isArray(sets) || !Array.isArray(deletedSetIds) || typeof notes !== 'object' || notes === null) return 'Invalid workout.'
  if (sets.length > MAX_SETS || deletedSetIds.length > MAX_SETS) return `Change up to ${MAX_SETS} sets at a time.`
  if (Object.keys(notes).length > MAX_NOTES) return 'Too many notes.'
  if (!deletedSetIds.every((id) => typeof id === 'string' && UUID.test(id))) return 'Invalid set.'

  const cleanSets: WorkoutSet[] = []
  for (const set of sets) {
    if (typeof set?.id !== 'string' || !UUID.test(set.id) || typeof set.exercise_id !== 'string') return 'Invalid set.'
    if (!Number.isInteger(set.set_number) || set.set_number < 1 || set.set_number > MAX_SETS) return 'Invalid set.'
    const { actual_reps = 0, actual_weight = 0, is_completed = false } = set
    const values = checkSetPatch({ actual_reps, actual_weight, is_completed })
    if (typeof values === 'string') return values
    cleanSets.push({ ...set, actual_reps, actual_weight, is_completed, ...values })
  }
  return { split, sets: cleanSets, deletedSetIds, notes }
}
