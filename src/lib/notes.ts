// The journal: notes on an exercise or on a whole workout, written in the tracker.

import type { IsoDate, PreviousNote, SplitType, WorkoutNotes } from './types'

export const MAX_NOTE_LENGTH = 500

/** Stands in for an exercise id in the note about the whole workout. */
export const WHOLE_WORKOUT = ''

export interface NoteRow {
  logId: string
  exerciseId: string
  note: string
  date: IsoDate
  split: SplitType
}

/**
 * Sorts notes into the ones written in workout `logId` and, for each exercise, the latest one from before `date`.
 * The previous note about a whole workout comes from the last one of the same split.
 */
export function pickNotes(rows: NoteRow[], logId: string, date: IsoDate, split: SplitType): WorkoutNotes {
  const current: Record<string, string> = {}
  const previous: Record<string, PreviousNote> = {}
  for (const row of rows) {
    if (row.logId === logId) {
      current[row.exerciseId] = row.note
      continue
    }
    if (row.date >= date) continue
    if (row.exerciseId === WHOLE_WORKOUT && row.split !== split) continue
    if (row.date > (previous[row.exerciseId]?.date ?? '')) previous[row.exerciseId] = { note: row.note, date: row.date }
  }
  return { current, previous }
}
