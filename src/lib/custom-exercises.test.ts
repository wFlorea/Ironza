import { describe, expect, it } from 'vitest'
import {
  MAX_EXERCISE_DESCRIPTION_LENGTH,
  MAX_EXERCISE_NAME_LENGTH,
  cleanExercise,
  findForEveryone,
  findOwn,
  isOwn,
} from './custom-exercises'
import type { CustomExercise, ExerciseDetails } from './types'

const flip: ExerciseDetails = { name: 'Tire Flip', muscle_group: 'glutes', description: 'Turn the tire over.' }
const own = (id: string, name: string, deleted = false): CustomExercise => ({
  ...flip,
  id,
  name,
  shared: false,
  suggestion: null,
  deleted,
})
const shared = (id: string, name: string): CustomExercise => ({ ...own(id, name), shared: true })

describe('cleanExercise', () => {
  it('takes out stray spaces', () => {
    const typed = { ...flip, name: '  Tire   Flip ', description: ' Turn the tire over.\n' }
    expect(cleanExercise(typed)).toEqual(flip)
  })

  it('keeps only what an exercise has', () => {
    expect(cleanExercise({ ...flip, user_id: 'someone-else' } as ExerciseDetails)).toEqual(flip)
  })

  it('works without a description', () => {
    expect(cleanExercise({ ...flip, description: '' })).toEqual({ ...flip, description: '' })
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
    expect(cleanExercise({ ...flip, ...change } as ExerciseDetails)).toBe(error)
  })

  it('refuses anything that is not an exercise', () => {
    expect(cleanExercise(null as unknown as ExerciseDetails)).toBe('Invalid exercise.')
    expect(cleanExercise('Tire Flip' as unknown as ExerciseDetails)).toBe('Invalid exercise.')
  })
})

describe('isOwn', () => {
  it('leaves out deleted ones and the ones everyone has', () => {
    expect([own('a', 'Tire Flip'), own('b', 'Zercher Squat', true), shared('c', 'Sled Drag')].filter(isOwn).map((e) => e.id)).toEqual(['a'])
  })
})

describe('findOwn', () => {
  it('ignores capitals', () => {
    expect(findOwn('tire FLIP', [own('a', 'Zercher Squat'), own('b', 'Tire Flip')])?.id).toBe('b')
    expect(findOwn('Flip', [own('b', 'Tire Flip')])).toBeUndefined()
  })

  it('takes the one in the list, or else the one deleted last', () => {
    const deleted = [own('a', 'Zercher Squat', true), own('b', 'Zercher Squat', true)]
    expect(findOwn('Zercher Squat', deleted)?.id).toBe('b')
    expect(findOwn('Zercher Squat', [own('c', 'Zercher Squat'), ...deleted])?.id).toBe('c')
  })

  it('never takes one that everyone has', () => {
    expect(findOwn('Sled Drag', [shared('c', 'Sled Drag')])).toBeUndefined()
  })
})

describe('findForEveryone', () => {
  it('finds a name in the app’s own list and among the accepted ones', () => {
    expect(findForEveryone('barbell bench press', [])?.name).toBe('Barbell Bench Press')
    expect(findForEveryone('sled drag', [own('a', 'Tire Flip'), shared('c', 'Sled Drag')])?.id).toBe('c')
  })

  it('leaves out the user’s own', () => {
    expect(findForEveryone('Tire Flip', [own('a', 'Tire Flip')])).toBeUndefined()
  })
})
