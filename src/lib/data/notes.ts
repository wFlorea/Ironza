import 'server-only'
import { pickNotes, type NoteRow } from '@/lib/notes'
import { REST_DAY, isSplitType } from '@/lib/splits'
import type { IsoDate, WorkoutDay, WorkoutNotes } from '@/lib/types'
import { getSession } from './session'

/** Notes read per lookup, newest workouts first; far more than a year of training needs. */
const NOTE_ROWS = 1000

/** The notes of a workout and, for each exercise, the latest one from before it. */
export async function getWorkoutNotes(day: Pick<WorkoutDay, 'id' | 'date' | 'split'>): Promise<WorkoutNotes> {
  const { user, supabase } = await getSession()
  const { data, error } = await supabase
    .from('workout_notes')
    .select('workout_log_id, exercise_id, note, workout_logs!inner(date, split)')
    .eq('workout_logs.user_id', user.id)
    .lte('workout_logs.date', day.date)
    .order('workout_logs(date)', { ascending: false })
    .limit(NOTE_ROWS)
  if (error) throw new Error(`Could not load your notes: ${error.message}`)

  // Each note belongs to one log, so the embedded log is a single object.
  const rows = data as unknown as {
    workout_log_id: string
    exercise_id: string
    note: string
    workout_logs: { date: IsoDate; split: string }
  }[]
  return pickNotes(
    rows.map(
      (row): NoteRow => ({
        logId: row.workout_log_id,
        exerciseId: row.exercise_id,
        note: row.note,
        date: row.workout_logs.date,
        split: isSplitType(row.workout_logs.split) ? row.workout_logs.split : REST_DAY,
      })
    ),
    day.id,
    day.date,
    day.split
  )
}
