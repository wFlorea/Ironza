import { describe, expect, it } from 'vitest'
import { MAX_EXERCISE_DESCRIPTION_LENGTH, MAX_EXERCISE_NAME_LENGTH, cleanExercise, findBuiltIn, findByName } from './custom-exercises'
import type { CustomExercise, ExerciseDetails } from './types'

const swing: ExerciseDetails = { name: 'Kettlebell Swing', muscle_group: 'glutes', description: 'Snap the hips forward.' }

describe('cleanExercise', () => {
  it('takes out stray spaces', () => {
    const typed = { ...swing, name: '  Kettlebell   Swing ', description: ' Snap the hips forward.\n' }
    expect(cleanExercise(typed)).toEqual(swing)
  })

  it('keeps only what an exercise has', () => {
    expect(cleanExercise({ ...swing, user_id: 'someone-else' } as ExerciseDetails)).toEqual(swing)
  })

  it('works without a description', () => {
    expect(cleanExercise({ ...swing, description: '' })).toEqual({ ...swing, description: '' })
  })

  it.each([
    ['no name', { name: ' ' }, 'Give the exercise a name.'],
    ['a long name', { name: 'x'.repeat(MAX_EXERCISE_NAME_LENGTH + 1) }, 'Keep the name under 50 characters.'],
    ['no muscle group', { muscle_group: undefined }, 'Pick the muscle it trains most.'],
    ['an unknown muscle group', { muscle_group: 'neck' }, 'Pick the muscle it trains most.'],
    [
      'a long description',
      { description: 'x'.repeat(MAX_EXERCISE_DESCRIPTION_LENGTH + 1) },
      'Keep the description under 300 characters.',
    ],
  ])('refuses %s', (_, change, error) => {
    expect(cleanExercise({ ...swing, ...change } as ExerciseDetails)).toBe(error)
  })

  it('refuses anything that is not an exercise', () => {
    expect(cleanExercise(null as unknown as ExerciseDetails)).toBe('Invalid exercise.')
    expect(cleanExercise('Kettlebell Swing' as unknown as ExerciseDetails)).toBe('Invalid exercise.')
  })
})

describe('findByName', () => {
  const own = (id: string, name: string, deleted = false): CustomExercise => ({ ...swing, id, name, deleted })

  it('ignores capitals', () => {
    expect(findByName('kettlebell SWING', [own('a', 'Power Clean'), own('b', 'Kettlebell Swing')])?.id).toBe('b')
    expect(findByName('Swing', [own('b', 'Kettlebell Swing')])).toBeUndefined()
  })

  it('takes the one in the list, or else the one deleted last', () => {
    const deleted = [own('a', 'Power Clean', true), own('b', 'Power Clean', true)]
    expect(findByName('Power Clean', deleted)?.id).toBe('b')
    expect(findByName('Power Clean', [own('c', 'Power Clean'), ...deleted])?.id).toBe('c')
  })
})

describe('findBuiltIn', () => {
  it('finds a name in the app’s own list', () => {
    expect(findBuiltIn('barbell bench press')?.name).toBe('Barbell Bench Press')
    expect(findBuiltIn('Kettlebell Swing')).toBeUndefined()
  })
})
