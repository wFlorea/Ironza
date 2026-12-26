import { describe, expect, it } from 'vitest'
import { checkSetPatch, estimateOneRepMax, isRestSeconds, isValidSetCount, readSetValue, renumber, setsToFill } from './sets'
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

describe('readSetValue', () => {
  it('keeps weights in kg, also typed in lb', () => {
    expect(readSetValue('actual_weight', '82.5', 'kg')).toBe(82.5)
    expect(readSetValue('actual_weight', '135', 'lb')).toBe(61.23)
  })

  it('takes whole reps', () => {
    expect(readSetValue('actual_reps', '12.7', 'kg')).toBe(12)
  })

  it('reads an empty field as 0 and stays within the limits', () => {
    expect(readSetValue('actual_weight', '', 'kg')).toBe(0)
    expect(readSetValue('actual_weight', '-5', 'kg')).toBe(0)
    expect(readSetValue('actual_weight', '8000', 'kg')).toBe(1000)
    expect(readSetValue('actual_reps', '5000', 'kg')).toBe(1000)
  })
})

describe('checkSetPatch', () => {
  it('keeps only what changed, with the weight to 0.01 kg', () => {
    expect(checkSetPatch({ actual_weight: 61.234 })).toEqual({ actual_weight: 61.23 })
    expect(checkSetPatch({ actual_reps: 8, is_completed: true })).toEqual({ actual_reps: 8, is_completed: true })
  })

  it('says what is wrong', () => {
    expect(checkSetPatch({ actual_weight: 1001 })).toBe('Weight must be between 0 and 1000 kg.')
    expect(checkSetPatch({ actual_reps: 2.5 })).toBe('Reps must be a whole number from 0 to 1000.')
    expect(checkSetPatch({ is_completed: 'yes' as unknown as boolean })).toBe('Invalid value.')
    expect(checkSetPatch({})).toBe('Nothing to save.')
  })
})

describe('renumber', () => {
  it('closes the gap in one exercise and leaves the others alone', () => {
    const [first, , third] = setsOf([60, 70, 80])
    const row = setsOf([40, 40], [], 'row').slice(1)
    expect(renumber([first, third, ...row], 'bench').map((set) => [set.id, set.set_number])).toEqual([
      ['bench-1', 1],
      ['bench-3', 2],
      ['row-2', 2],
    ])
  })
})

describe('setsToFill', () => {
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

  it('goes on past ticked-off sets that are not settled yet', () => {
    const sets = setsOf([60, 60, 60], [1, 2, 3])
    const isSettled = (set: WorkoutSet) => set.id === 'bench-3'
    expect(setsToFill(sets, sets[0], 'actual_weight', isSettled).map((set) => set.id)).toEqual(['bench-2'])
  })

  it('looks at the field being typed in', () => {
    expect(setsToFill(setsOf([60, 80]), setsOf([60, 80])[0], 'actual_reps').map((set) => set.id)).toEqual(['bench-2'])
  })

  it('leaves other exercises alone', () => {
    const bench = setsOf([0, 0])
    expect(setsToFill([...bench, ...setsOf([0, 0], [], 'row')], bench[0], 'actual_weight').map((set) => set.id)).toEqual(['bench-2'])
  })
})
