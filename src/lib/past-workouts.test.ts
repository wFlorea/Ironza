import { describe, expect, it } from 'vitest'
import { WHOLE_WORKOUT } from './notes'
import { checkWorkoutEdits, isPastDay, workoutEdits } from './past-workouts'
import type { WorkoutDraft, WorkoutEdits, WorkoutSet } from './types'

const uuid = (n: number) => `00000000-0000-4000-8000-00000000000${n}`

function setOf(n: number, weight: number, change: Partial<WorkoutSet> = {}): WorkoutSet {
  return {
    id: uuid(n),
    exercise_id: 'ex-001',
    exercise_name: 'Barbell Bench Press',
    set_number: n,
    actual_reps: 10,
    actual_weight: weight,
    is_completed: true,
    ...change,
  }
}

const saved: WorkoutDraft = {
  split: 'Push',
  sets: [setOf(1, 80), setOf(2, 800), setOf(3, 80)],
  notes: { 'ex-001': 'Felt light', [WHOLE_WORKOUT]: 'Slept badly' },
}

describe('isPastDay', () => {
  it('takes days up to yesterday', () => {
    expect(isPastDay('2026-12-25', '2026-12-26')).toBe(true)
    expect(isPastDay('2026-12-26', '2026-12-26')).toBe(false)
    expect(isPastDay('2026-12-27', '2026-12-26')).toBe(false)
  })

  it('turns down anything else', () => {
    expect(isPastDay('2026-02-30', '2026-12-26')).toBe(false)
    expect(isPastDay('0202-12-18', '2026-12-26')).toBe(false)
    expect(isPastDay(undefined, '2026-12-26')).toBe(false)
  })
})

describe('workoutEdits', () => {
  it('is null when nothing changed', () => {
    expect(workoutEdits(saved, { ...saved, notes: { ...saved.notes, 'ex-002': ' ' } })).toBeNull()
  })

  it('has only the set that was corrected', () => {
    const edited = { ...saved, sets: [saved.sets[0], setOf(2, 80), saved.sets[2]] }
    expect(workoutEdits(saved, edited)).toEqual({ split: 'Push', sets: [setOf(2, 80)], deletedSetIds: [], notes: {} })
  })

  it('has the deleted set, and the ones that got its number', () => {
    const moved = setOf(3, 80, { set_number: 2 })
    expect(workoutEdits(saved, { ...saved, sets: [saved.sets[0], moved] })).toEqual({
      split: 'Push',
      sets: [moved],
      deletedSetIds: [uuid(2)],
      notes: {},
    })
  })

  it('has every set of a workout that was forgotten', () => {
    const none: WorkoutDraft = { split: 'Push', sets: [], notes: {} }
    expect(workoutEdits(none, { ...none, sets: saved.sets })?.sets).toEqual(saved.sets)
  })

  it('has the notes that changed, empty when they were removed', () => {
    const edited = { ...saved, notes: { 'ex-001': 'Felt heavy ', 'ex-002': 'New', [WHOLE_WORKOUT]: '' } }
    expect(workoutEdits(saved, edited)?.notes).toEqual({ 'ex-001': 'Felt heavy', 'ex-002': 'New', [WHOLE_WORKOUT]: '' })
    expect(workoutEdits(saved, { ...saved, notes: {} })?.notes).toEqual({ 'ex-001': '', [WHOLE_WORKOUT]: '' })
  })

  it('has a new workout type', () => {
    expect(workoutEdits(saved, { ...saved, split: 'Upper' })).toMatchObject({ split: 'Upper', sets: [] })
  })
})

describe('checkWorkoutEdits', () => {
  const edits: WorkoutEdits = { split: 'Push', sets: [setOf(2, 80)], deletedSetIds: [uuid(3)], notes: { 'ex-001': 'Better' } }
  const withSet = (change: Partial<Record<keyof WorkoutSet, unknown>>) =>
    checkWorkoutEdits({ ...edits, sets: [{ ...setOf(2, 80), ...change } as WorkoutSet] })

  it('passes good ones on', () => {
    expect(checkWorkoutEdits(edits)).toEqual(edits)
    expect(withSet({ actual_weight: 61.234 })).toMatchObject({ sets: [{ actual_weight: 61.23 }] })
  })

  it('turns down values outside the limits', () => {
    expect(withSet({ actual_weight: 1001 })).toBe('Weight must be between 0 and 1000 kg.')
    expect(withSet({ actual_reps: -1 })).toBe('Reps must be a whole number from 0 to 1000.')
    expect(withSet({ set_number: 0 })).toBe('Invalid set.')
    expect(withSet({ id: 'x' })).toBe('Invalid set.')
  })

  it('turns down anything that is not a workout', () => {
    expect(checkWorkoutEdits(undefined as unknown as WorkoutEdits)).toBe('Unknown workout type.')
    expect(checkWorkoutEdits({ split: 'Push' } as WorkoutEdits)).toBe('Invalid workout.')
    expect(checkWorkoutEdits({ ...edits, deletedSetIds: ['x'] })).toBe('Invalid set.')
    expect(checkWorkoutEdits({ ...edits, sets: Array.from({ length: 201 }, () => setOf(1, 80)) })).toBe('Change up to 200 sets at a time.')
  })
})
