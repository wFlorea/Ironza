import { describe, expect, it } from 'vitest'
import { WHOLE_WORKOUT, pickNotes, type NoteRow } from './notes'

const row = (logId: string, date: string, exerciseId: string, note: string, split: NoteRow['split'] = 'Push'): NoteRow => ({
  logId,
  date,
  exerciseId,
  note,
  split,
})

describe('pickNotes', () => {
  it('keeps today’s notes apart from earlier ones', () => {
    const rows = [row('today', '2026-12-23', 'ex-001', 'now'), row('old', '2026-12-16', 'ex-001', 'before')]
    expect(pickNotes(rows, 'today', '2026-12-23', 'Push')).toEqual({
      current: { 'ex-001': 'now' },
      previous: { 'ex-001': { note: 'before', date: '2026-12-16' } },
    })
  })

  it('shows the latest earlier note, whatever order they come in and whichever split it was', () => {
    const rows = [
      row('a', '2026-12-02', 'ex-001', 'oldest'),
      row('c', '2026-12-16', 'ex-001', 'latest', 'Upper'),
      row('b', '2026-12-09', 'ex-001', 'middle'),
    ]
    expect(pickNotes(rows, 'today', '2026-12-23', 'Push').previous['ex-001'].note).toBe('latest')
  })

  it('only takes a whole-workout note from the same split', () => {
    const rows = [
      row('a', '2026-12-09', WHOLE_WORKOUT, 'push day'),
      row('b', '2026-12-16', WHOLE_WORKOUT, 'leg day', 'Legs'),
    ]
    expect(pickNotes(rows, 'today', '2026-12-23', 'Push').previous[WHOLE_WORKOUT].note).toBe('push day')
  })

  it('ignores notes from later days', () => {
    expect(pickNotes([row('a', '2026-12-24', 'ex-001', 'x')], 'today', '2026-12-23', 'Push').previous).toEqual({})
  })
})
