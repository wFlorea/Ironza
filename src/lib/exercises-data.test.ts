import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { EXERCISES, searchExercises } from './exercises-data'
import type { Exercise } from './types'

const names = (query: string) => searchExercises(EXERCISES, query).map((e) => e.name)

describe('EXERCISES', () => {
  it('has every id and every name only once', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length)
    expect(new Set(EXERCISES.map((e) => e.name.toLowerCase())).size).toBe(EXERCISES.length)
  })

  it('has the video and the picture of every exercise with a video, and no others', () => {
    const files = EXERCISES.flatMap(({ video }) => (video ? [`${video}.mp4`, `${video}.webp`] : []))
    expect(readdirSync('public/videos').sort()).toEqual(files.sort())
  })
})

describe('searchExercises', () => {
  it('lists everything without a query, by muscle group', () => {
    const all = searchExercises(EXERCISES, '')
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
    ['muscle up', 'Muscle-ups'],
    ['hex bar deadlift', 'Trap Bar Deadlift'],
    ['air squat', 'Bodyweight Squat'],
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
      ...new Set(searchExercises(EXERCISES, query, () => true, ['chest', 'shoulders', 'triceps']).map((e) => e.muscle_group)),
    ]
    expect(groups('press').slice(0, 3)).toEqual(['chest', 'shoulders', 'triceps'])
    expect(groups('curl')[0]).toBe('biceps')
  })

  it('searches the exercises it is given, which can include the user’s own', () => {
    const flip: Exercise = { id: 'own', name: 'Tire Flip', muscle_group: 'glutes', description: '' }
    expect(searchExercises([flip, ...EXERCISES], 'tire flip')).toEqual([flip])
    expect(names('tire flip')).toEqual([])
  })

  it('finds nothing when a word is nowhere', () => {
    expect(names('bench zzz')).toEqual([])
  })
})
