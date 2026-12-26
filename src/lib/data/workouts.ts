import 'server-only'
import { cache } from 'react'
import { addDays } from '@/lib/date'
import { getRoutine, resolveItems, workoutChanges } from '@/lib/routines'
import { isAddedLater, isStillGoing } from '@/lib/schedule'
import { DEFAULT_REPS } from '@/lib/sets'
import { REST_DAY, isSplitType } from '@/lib/splits'
import type { DaySummary, IsoDate, PastWorkout, PlannedExercise, RoutineItem, SetValues, WorkoutDay, WorkoutSet } from '@/lib/types'
import { allRows } from './all-rows'
import { getCustomExercises } from './exercises'
import { getRoutineTemplates } from './plans'
import { getSession, getTimeZone } from './session'

export const SET_COLUMNS = 'id, exercise_id, exercise_name, set_number, actual_reps, actual_weight, is_completed'

interface SetRow {
  id: string
  exercise_id: string
  exercise_name: string
  set_number: number
  actual_reps: number | null
  actual_weight: number | string | null
  is_completed: boolean | null
}

export function toWorkoutSet(row: SetRow): WorkoutSet {
  return {
    id: row.id,
    exercise_id: row.exercise_id,
    exercise_name: row.exercise_name,
    set_number: row.set_number,
    actual_reps: Number(row.actual_reps ?? 0),
    actual_weight: Number(row.actual_weight ?? 0),
    is_completed: Boolean(row.is_completed),
  }
}

/**
 * Sets in the order they should be shown: the exercises of `routine` first, the others by when they were added, and then
 * by set number.
 */
export function sortSets(sets: WorkoutSet[], routine: RoutineItem[] = []): WorkoutSet[] {
  const exerciseIds = [...new Set([...routine.map((item) => item.exerciseId), ...sets.map((s) => s.exercise_id)])]
  const position = new Map(exerciseIds.map((id, i) => [id, i]))
  return [...sets].sort(
    (a, b) => position.get(a.exercise_id)! - position.get(b.exercise_id)! || a.set_number - b.set_number
  )
}

/** Today's workout; just after midnight that can still be yesterday's (see `isStillGoing`), until today's has started. */
export const getCurrentWorkout = cache(async (today: IsoDate): Promise<WorkoutDay | null> => {
  const [{ user, supabase }, timeZone] = await Promise.all([getSession(), getTimeZone()])
  const { data, error } = await supabase
    .from('workout_logs')
    .select(`id, date, split, finished_at, workout_sets(${SET_COLUMNS}, created_at)`)
    .eq('user_id', user.id)
    .in('date', [today, addDays(today, -1)])
    .order('created_at', { referencedTable: 'workout_sets' })
  if (error) throw new Error(`Could not load the workout: ${error.message}`)

  const todays = data.find((log) => log.date === today)
  const yesterdays = data.find((log) => log.date !== today)
  const goesOn =
    !todays?.workout_sets.length &&
    yesterdays &&
    isStillGoing(yesterdays.finished_at, yesterdays.workout_sets.at(-1)?.created_at, new Date(), timeZone)
  const log = goesOn ? yesterdays : todays
  if (!log) return null

  return {
    id: log.id,
    date: log.date,
    split: isSplitType(log.split) ? log.split : REST_DAY,
    finished_at: log.finished_at,
    sets: sortSets(log.workout_sets.map(toWorkoutSet)),
  }
})

/** The workout of a day that's over, with its notes; null when nothing was logged or planned for just that day. */
export async function getPastWorkout(date: IsoDate): Promise<PastWorkout | null> {
  const [{ user, supabase }, templates] = await Promise.all([getSession(), getRoutineTemplates()])
  const { data: log, error } = await supabase
    .from('workout_logs')
    .select(`id, split, workout_sets(${SET_COLUMNS}), workout_notes(exercise_id, note)`)
    .eq('user_id', user.id)
    .eq('date', date)
    .order('created_at', { referencedTable: 'workout_sets' })
    .maybeSingle()
  if (error) throw new Error(`Could not load the workout: ${error.message}`)
  if (!log) return null

  const split = isSplitType(log.split) ? log.split : REST_DAY
  return {
    id: log.id,
    date,
    split,
    sets: sortSets(log.workout_sets.map(toWorkoutSet), getRoutine(split, templates)),
    notes: Object.fromEntries(log.workout_notes.map((row) => [row.exercise_id, row.note])),
  }
}

/** Rows read per lookup; enough for the last few sessions of every exercise in a routine. */
const LAST_PERFORMANCE_ROWS = 500

/**
 * Reps and weight of each exercise's sets from the last day before `before` it was done, in set
 * order, so new sets can start from what the user lifted last time. A set counts once it is
 * ticked off or has a weight entered, so values typed in without ticking aren't lost.
 */
export async function getLastPerformance(exerciseIds: string[], before: IsoDate): Promise<Map<string, SetValues[]>> {
  const result = new Map<string, SetValues[]>()
  if (exerciseIds.length === 0) return result

  const { user, supabase } = await getSession()
  const { data, error } = await supabase
    .from('workout_sets')
    .select('exercise_id, set_number, actual_reps, actual_weight, workout_logs!inner(date)')
    .eq('workout_logs.user_id', user.id)
    .lt('workout_logs.date', before)
    .in('exercise_id', exerciseIds)
    .or('is_completed.eq.true,actual_weight.gt.0')
    .order('workout_logs(date)', { ascending: false })
    .limit(LAST_PERFORMANCE_ROWS)
  if (error) throw new Error(`Could not load your previous sets: ${error.message}`)

  // Each set belongs to one log, so the embedded log is a single object.
  const rows = data as unknown as (Omit<SetRow, 'id' | 'exercise_name' | 'is_completed'> & { workout_logs: { date: IsoDate } })[]
  const lastDates = new Map<string, IsoDate>()
  for (const row of rows) {
    const date = row.workout_logs.date
    if (date > (lastDates.get(row.exercise_id) ?? '')) lastDates.set(row.exercise_id, date)
  }
  const lastSets = rows
    .filter((row) => row.workout_logs.date === lastDates.get(row.exercise_id))
    .sort((a, b) => a.set_number - b.set_number)
  for (const row of lastSets) {
    const values = { actual_reps: Number(row.actual_reps ?? 0), actual_weight: Number(row.actual_weight ?? 0) }
    result.set(row.exercise_id, [...(result.get(row.exercise_id) ?? []), values])
  }
  return result
}

/**
 * New sets that bring `exercises` up to as many as the routine asks for, after the sets they
 * already have in `logged`. Each starts from the reps and weight of the same set last time;
 * extra sets repeat the set before them. Nothing is ticked off.
 */
export async function seedSets(logId: string, exercises: PlannedExercise[], today: IsoDate, logged: WorkoutSet[] = []) {
  // Starting from defaults beats failing the whole workout when the history can't be read.
  const previous = await getLastPerformance(exercises.map((e) => e.id), today).catch((error) => {
    console.error('[seedSets]', error)
    return new Map<string, SetValues[]>()
  })
  return exercises.flatMap((exercise) => {
    const last = previous.get(exercise.id) ?? []
    const current = sortSets(logged.filter((s) => s.exercise_id === exercise.id))
    const lastNumber = current.at(-1)?.set_number ?? 0
    return Array.from({ length: Math.max(exercise.sets - current.length, 0) }, (_, k) => {
      const i = current.length + k
      const values = last[i] ?? current.at(-1) ?? last.at(-1)
      return {
        workout_log_id: logId,
        exercise_id: exercise.id,
        exercise_name: exercise.name,
        set_number: lastNumber + k + 1,
        actual_reps: values?.actual_reps ?? DEFAULT_REPS,
        actual_weight: values?.actual_weight ?? 0,
        is_completed: false,
      }
    })
  })
}

/**
 * Brings a workout along after its routine went from `before` to `after` in Plan: exercises that were added get their
 * sets, and ones that left lose theirs (see `workoutChanges`). Failing only leaves the workout as it was, with
 * "Sync with plan" on the tracker to catch up, so it's logged and not reported.
 */
export async function followRoutine(day: WorkoutDay, before: RoutineItem[], after: RoutineItem[]): Promise<void> {
  // A workout without sets hasn't started, and starts from the new routine.
  if (day.finished_at !== null || day.sets.length === 0) return
  const { add, removeSetIds } = workoutChanges(before, after, day.sets)

  const { supabase } = await getSession()
  if (add.length > 0) {
    const { error } = await supabase
      .from('workout_sets')
      .insert(await seedSets(day.id, resolveItems(add, await getCustomExercises()), day.date, day.sets))
    if (error) return console.error('[followRoutine]', error.message)
  }
  if (removeSetIds.length > 0) {
    const { error } = await supabase.from('workout_sets').delete().in('id', removeSetIds)
    if (error) console.error('[followRoutine]', error.message)
  }
}

/** Every logged or planned day, with set counts, for streaks and stats. */
export const getWorkoutHistory = cache(async (): Promise<DaySummary[]> => {
  const { user, supabase } = await getSession()
  const { data, error } = await allRows((from, to) =>
    supabase
      .from('workout_logs')
      .select('date, split, finished_at, created_at, workout_sets(exercise_id, is_completed)')
      .eq('user_id', user.id)
      .order('date')
      .range(from, to)
  )
  if (error) throw new Error(`Could not load your workout history: ${error.message}`)

  return data.map((row) => {
    const sets: { exercise_id: string; is_completed: boolean | null }[] = row.workout_sets ?? []
    const exerciseIds = new Set(sets.map((s) => s.exercise_id))
    const unfinishedIds = new Set(sets.filter((s) => !s.is_completed).map((s) => s.exercise_id))
    return {
      date: row.date,
      split: isSplitType(row.split) ? row.split : REST_DAY,
      totalSets: sets.length,
      completedSets: sets.filter((s) => s.is_completed).length,
      totalExercises: exerciseIds.size,
      completedExercises: exerciseIds.size - unfinishedIds.size,
      finished: row.finished_at !== null,
      addedLater: isAddedLater(row.date, row.created_at),
    }
  })
})
