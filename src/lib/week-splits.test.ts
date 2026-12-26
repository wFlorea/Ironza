import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DEFAULT_ROUTINES, resolveRoutine } from './routines'
import { REST_DAY, SPLIT_OPTIONS, WORKOUT_SPLIT_OPTIONS, isSplitType } from './splits'
import { WEEK_SPLITS, findWeekSplit, getWeekSplit, isEmptyWeek, musclesInWeek, trainingDays } from './week-splits'
import type { WeeklyPlan } from './types'

const EMPTY_WEEK: WeeklyPlan = Array.from({ length: 7 }, () => REST_DAY)
const weekOf = (id: string) => getWeekSplit(id)!.week
const timesAWeek = (week: WeeklyPlan) => Object.fromEntries(musclesInWeek(week).map(({ label, times }) => [label, times]))

describe('WEEK_SPLITS', () => {
  it.each(WEEK_SPLITS)('$name fills all 7 days with workouts the app knows', ({ week }) => {
    expect(week).toHaveLength(7)
    expect(week.every(isSplitType)).toBe(true)
  })

  it('lists the most stars first, and then the fewest days', () => {
    const order = WEEK_SPLITS.map(({ stars, week }) => [stars, trainingDays(week)])
    expect(order).toEqual([...order].sort((a, b) => b[0] - a[0] || a[1] - b[1]))
  })

  it('rates a split with muscles that are trained only once below the others', () => {
    for (const { stars, week } of WEEK_SPLITS) {
      const least = Math.min(...Object.values(timesAWeek(week)))
      expect(least >= 2).toBe(stars >= 3)
    }
  })
})

describe('findWeekSplit', () => {
  it.each(WEEK_SPLITS)('recognises $name', (split) => {
    expect(findWeekSplit(split.week)).toBe(split)
  })

  it('still recognises it with the days moved around', () => {
    expect(findWeekSplit([REST_DAY, 'Push', 'Pull', 'Legs', REST_DAY, 'Upper', 'Lower'])?.id).toBe('pplul')
  })

  it('finds nothing for a week of your own, or an empty one', () => {
    expect(findWeekSplit(['Push', 'Pull', REST_DAY, 'Legs', 'Push', 'Pull', REST_DAY])).toBeUndefined()
    expect(findWeekSplit(EMPTY_WEEK)).toBeUndefined()
  })
})

describe('isEmptyWeek', () => {
  it('is only true without a single workout', () => {
    expect(isEmptyWeek(EMPTY_WEEK)).toBe(true)
    expect(isEmptyWeek(weekOf('full-body'))).toBe(false)
  })
})

describe('musclesInWeek', () => {
  it('marks the days each muscle is trained', () => {
    const chest = musclesInWeek(weekOf('pplul')).find(({ label }) => label === 'Chest')
    expect(chest).toEqual({ label: 'Chest', days: [true, false, false, false, true, false, false], times: 2 })
  })

  it('counts a muscle that comes along on another day', () => {
    expect(timesAWeek(weekOf('bro'))).toEqual({ Chest: 1, Back: 1, Shoulders: 1, Biceps: 2, Triceps: 2, Legs: 1 })
    expect(timesAWeek(EMPTY_WEEK).Chest).toBe(0)
  })
})

// Here because a split is only ready to use when all of its workouts are.
describe('workout types', () => {
  it.each(WORKOUT_SPLIT_OPTIONS)('$name starts with exercises for its own muscles', ({ id, targetMuscleGroups }) => {
    const exercises = resolveRoutine(id, {}, [])
    expect(exercises).toHaveLength(DEFAULT_ROUTINES[id].length)
    expect(exercises.filter((exercise) => !targetMuscleGroups.includes(exercise.muscle_group))).toEqual([])
  })

  it('are all allowed by the database', () => {
    const schema = readFileSync('supabase-schema.sql', 'utf8')
    const allowed = [...schema.matchAll(/CHECK \(split IN \(([^)]*)\)/g)].map(([, list]) => list.match(/[^']+(?=',|'$)/g))
    const all = SPLIT_OPTIONS.map(({ id }) => id).sort()
    const workouts = WORKOUT_SPLIT_OPTIONS.map(({ id }) => id).sort()
    // weekly_plans, routine_templates (a rest day has no routine), workout_logs
    expect(allowed.map((ids) => ids?.sort())).toEqual([all, workouts, all])
  })
})
