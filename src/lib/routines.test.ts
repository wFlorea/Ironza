import { describe, expect, it } from 'vitest'
import { resolveItems, workoutChanges } from './routines'
import type { CustomExercise, WorkoutSet } from './types'

let nextId = 0

/** `count` sets of an exercise as logged in a workout; the first `done` are ticked off. */
function logged(exerciseId: string, count: number, done = 0): WorkoutSet[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `set-${++nextId}`,
    exercise_id: exerciseId,
    exercise_name: exerciseId,
    set_number: i + 1,
    actual_reps: 10,
    actual_weight: 0,
    is_completed: i < done,
  }))
}

const item = (exerciseId: string, sets = 3) => ({ exerciseId, sets })

describe('resolveItems', () => {
  it('looks up the exercises of the app and of the user, also deleted ones, and skips unknown ones', () => {
    const own = (id: string, deleted: boolean): CustomExercise => ({
      id,
      name: id,
      muscle_group: 'glutes',
      description: '',
      shared: false,
      suggestion: null,
      deleted,
    })
    const items = [item('swing', 5), item('ex-001'), item('gone'), item('clean')]
    expect(resolveItems(items, [own('clean', true), own('swing', false)])).toMatchObject([
      { name: 'swing', sets: 5 },
      { name: 'Barbell Bench Press', sets: 3 },
      { name: 'clean', sets: 3 },
    ])
  })
})

describe('workoutChanges', () => {
  it('adds the exercises that are new in the routine', () => {
    const changes = workoutChanges([item('bench')], [item('bench'), item('dips')], logged('bench', 3))
    expect(changes).toEqual({ add: [item('dips')], removeSetIds: [] })
  })

  it('leaves an exercise alone when it was already added just for today', () => {
    const changes = workoutChanges([], [item('dips')], logged('dips', 3))
    expect(changes.add).toEqual([])
  })

  it('tops up an exercise that got more sets, unless it has been started', () => {
    const before = [item('bench'), item('dips')]
    const after = [item('bench', 4), item('dips', 4)]
    const changes = workoutChanges(before, after, [...logged('bench', 3), ...logged('dips', 3, 1)])
    expect(changes.add).toEqual([item('bench', 4)])
  })

  it('does not bring back sets deleted on purpose when something else changes', () => {
    const changes = workoutChanges([item('bench'), item('row')], [item('bench'), item('row'), item('dips')], logged('bench', 3))
    expect(changes.add).toEqual([item('dips')])
  })

  it('drops the sets of an exercise that left the routine, unless one is ticked off', () => {
    const bench = logged('bench', 3)
    const changes = workoutChanges([item('bench'), item('row')], [], [...bench, ...logged('row', 3, 1)])
    expect(changes.removeSetIds).toEqual(bench.map((set) => set.id))
  })

  it('keeps exercises that were never in the routine', () => {
    const changes = workoutChanges([item('bench')], [], logged('curl', 3))
    expect(changes.removeSetIds).toEqual([])
  })
})
