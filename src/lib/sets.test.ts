import { describe, expect, it } from 'vitest'
import { estimateOneRepMax, isRestSeconds, isValidSetCount, setsToFill } from './sets'
import type { WorkoutSet } from './types'

describe('estimateOneRepMax', () => {
  it('is the weight itself for a single', () => {
    expect(estimateOneRepMax(100, 1)).toBe(100)
  })

  it('follows Epley, to the nearest 0.5 kg', () => {
    // 100 × (1 + 5/30) = 116.67
    expect(estimateOneRepMax(100, 5)).toBe(116.5)
    // 100 × (1 + 10/30) = 133.33
    expect(estimateOneRepMax(100, 10)).toBe(133.5)
  })

  it('is null for bodyweight sets, high reps and odd input', () => {
    expect(estimateOneRepMax(0, 5)).toBeNull()
    expect(estimateOneRepMax(100, 13)).toBeNull()
    expect(estimateOneRepMax(100, 0)).toBeNull()
    expect(estimateOneRepMax(100, 2.5)).toBeNull()
  })
})

describe('isValidSetCount and isRestSeconds', () => {
  it('accepts only the allowed values', () => {
    expect(isValidSetCount(3)).toBe(true)
    expect(isValidSetCount(6)).toBe(false)
    expect(isValidSetCount(2.5)).toBe(false)
    expect(isRestSeconds(90)).toBe(true)
    expect(isRestSeconds(45)).toBe(false)
  })
})

describe('setsToFill', () => {
  /** An exercise's sets with these weights; `done` lists the numbers of the ticked-off ones. */
  function setsOf(weights: number[], done: number[] = [], exerciseId = 'bench'): WorkoutSet[] {
    return weights.map((weight, i) => ({
      id: `${exerciseId}-${i + 1}`,
      exercise_id: exerciseId,
      exercise_name: exerciseId,
      set_number: i + 1,
      actual_reps: 10,
      actual_weight: weight,
      is_completed: done.includes(i + 1),
    }))
  }
  const filledBy = (sets: WorkoutSet[], index: number) => setsToFill(sets, sets[index], 'actual_weight').map((set) => set.id)

  it('fills the sets after the one being typed in', () => {
    expect(filledBy(setsOf([0, 0, 0]), 0)).toEqual(['bench-2', 'bench-3'])
    expect(filledBy(setsOf([0, 0, 0]), 1)).toEqual(['bench-3'])
  })

  it('stops at a set with its own value', () => {
    expect(filledBy(setsOf([60, 60, 80, 60]), 0)).toEqual(['bench-2'])
  })

  it('stops at a set that is ticked off', () => {
    expect(filledBy(setsOf([60, 60, 60], [2]), 0)).toEqual([])
  })

  it('looks at the field being typed in', () => {
    expect(setsToFill(setsOf([60, 80]), setsOf([60, 80])[0], 'actual_reps').map((set) => set.id)).toEqual(['bench-2'])
  })

  it('leaves other exercises alone', () => {
    const bench = setsOf([0, 0])
    expect(setsToFill([...bench, ...setsOf([0, 0], [], 'row')], bench[0], 'actual_weight').map((set) => set.id)).toEqual(['bench-2'])
  })
})
