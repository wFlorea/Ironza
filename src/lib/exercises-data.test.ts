import { describe, expect, it } from 'vitest'
import { EXERCISES, searchExercises } from './exercises-data'

const names = (query: string) => searchExercises(query).map((e) => e.name)

describe('searchExercises', () => {
  it('lists everything without a query, by muscle group', () => {
    const all = searchExercises('')
    expect(all).toHaveLength(EXERCISES.length)
    expect(all[0].muscle_group).toBe('chest')
    expect(all.at(-1)?.muscle_group).toBe('cardio')
  })

  it.each([
    ['push up', 'Push-ups'],
    ['pushup', 'Push-ups'],
    ['pull ups', 'Pull-ups'],
    ['lat pull down', 'Lat Pulldown'],
    ['skullcrusher', 'Skull Crushers'],
    ['t bar row', 'T-Bar Row'],
    ['farmers walk', "Farmer's Walk"],
    ['squats', 'Barbell Back Squat'],
    ['biceps curl', 'Barbell Bicep Curl'],
    ['tricep pushdown', 'Triceps Rope Pushdown'],
    ['  Bench PRESS ', 'Barbell Bench Press'],
  ])('finds "%s"', (query, name) => {
    expect(names(query)[0]).toBe(name)
  })

  it('takes the words in any order, and from the muscle group and description too', () => {
    expect(names('dumbbell bench')).toContain('Flat Dumbbell Press')
    expect(names('chest fly')).toContain('Cable Flyes (Cross-over)')
    expect(names('press leg')[0]).toBe('Leg Press')
  })

  it('puts exercises with the words in their name before the ones that only mention them', () => {
    const found = names('hip thrust')
    expect(found.indexOf('Hip Thrust Machine')).toBeLessThan(found.indexOf('Glute Bridge'))
  })

  it('puts the groups in `groupOrder` first, and the others in their usual order', () => {
    const groups = (query: string) => [
      ...new Set(searchExercises(query, () => true, ['chest', 'shoulders', 'triceps']).map((e) => e.muscle_group)),
    ]
    expect(groups('press').slice(0, 3)).toEqual(['chest', 'shoulders', 'triceps'])
    expect(groups('curl')[0]).toBe('biceps')
  })

  it('finds nothing when a word is nowhere', () => {
    expect(names('bench zzz')).toEqual([])
  })
})
