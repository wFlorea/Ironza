import { getExercise } from './exercises-data'
import { DEFAULT_SETS_PER_EXERCISE } from './sets'
import { REST_DAY } from './splits'
import type { CustomExercise, PlannedExercise, RoutineItem, RoutineTemplates, SplitType, WorkoutSet, WorkoutSplit } from './types'

/** Exercises used for a split until the user customises it in Plan. */
export const DEFAULT_ROUTINES: Record<WorkoutSplit, string[]> = {
  Push: ['ex-002', 'ex-001', 'ex-006', 'ex-034', 'ex-035', 'ex-046'],
  Pull: ['ex-012', 'ex-013', 'ex-015', 'ex-037', 'ex-041', 'ex-043'],
  Legs: ['ex-021', 'ex-022', 'ex-023', 'ex-025', 'ex-026', 'ex-030'],
  Upper: ['ex-001', 'ex-012', 'ex-034', 'ex-015', 'ex-042', 'ex-046'],
  Lower: ['ex-021', 'ex-023', 'ex-024', 'ex-026', 'ex-051', 'ex-030'],
  Arms: ['ex-041', 'ex-042', 'ex-044', 'ex-049', 'ex-048', 'ex-046', 'ex-063'],
  Chest: ['ex-001', 'ex-002', 'ex-008', 'ex-006', 'ex-010'],
  Back: ['ex-011', 'ex-013', 'ex-012', 'ex-015', 'ex-016'],
  Shoulders: ['ex-033', 'ex-034', 'ex-035', 'ex-037', 'ex-038'],
  'Chest & Back': ['ex-001', 'ex-013', 'ex-002', 'ex-012', 'ex-006', 'ex-015'],
  'Shoulders & Arms': ['ex-034', 'ex-035', 'ex-038', 'ex-041', 'ex-048', 'ex-043', 'ex-046'],
  'Cardio & Core': ['ex-057', 'ex-054', 'ex-051', 'ex-052', 'ex-053'],
  'Full Body': ['ex-021', 'ex-001', 'ex-013', 'ex-033', 'ex-023', 'ex-051'],
}

export function getRoutine(split: SplitType, templates: RoutineTemplates): RoutineItem[] {
  if (split === REST_DAY) return []
  return templates[split] ?? DEFAULT_ROUTINES[split].map((exerciseId) => ({ exerciseId, sets: DEFAULT_SETS_PER_EXERCISE }))
}

/** The exercises of `items`, looked up in the app's list and the user's own (`custom`). */
export function resolveItems(items: RoutineItem[], custom: CustomExercise[]): PlannedExercise[] {
  return items.flatMap(({ exerciseId, sets }) => {
    const exercise = getExercise(exerciseId, custom)
    return exercise ? [{ ...exercise, sets }] : []
  })
}

export function resolveRoutine(split: SplitType, templates: RoutineTemplates, custom: CustomExercise[]): PlannedExercise[] {
  return resolveItems(getRoutine(split, templates), custom)
}

/**
 * What a routine's change from `before` to `after` means for a workout that has already started with `sets`: the
 * exercises to bring up to their planned sets (new ones, and ones that got more), and the sets to delete (of exercises
 * that left the routine). Exercises with a ticked-off set stay as they are, and so does everything that didn't change,
 * so sets deleted on purpose don't come back.
 */
export function workoutChanges(
  before: RoutineItem[],
  after: RoutineItem[],
  sets: WorkoutSet[]
): { add: RoutineItem[]; removeSetIds: string[] } {
  const setsBefore = new Map(before.map((item) => [item.exerciseId, item.sets]))
  const keptIds = new Set(after.map((item) => item.exerciseId))
  const startedIds = new Set(sets.filter((s) => s.is_completed).map((s) => s.exercise_id))
  const loggedCount = (exerciseId: string) => sets.filter((s) => s.exercise_id === exerciseId).length

  return {
    add: after.filter(
      (item) =>
        item.sets > (setsBefore.get(item.exerciseId) ?? 0) &&
        !startedIds.has(item.exerciseId) &&
        loggedCount(item.exerciseId) < item.sets
    ),
    removeSetIds: sets
      .filter((s) => setsBefore.has(s.exercise_id) && !keptIds.has(s.exercise_id) && !startedIds.has(s.exercise_id))
      .map((s) => s.id),
  }
}

export function isCustomRoutine(split: WorkoutSplit, templates: RoutineTemplates): boolean {
  return templates[split] !== undefined
}
