import { describe, expect, it } from 'vitest'
import { isAddedLater, isStillGoing, pastDates, workoutIds } from './schedule'
import { WEEK_SPLITS } from './week-splits'

describe('isStillGoing', () => {
  const now = new Date('2026-12-26T00:30:00Z')

  it('keeps a workout from before midnight while sets were added lately', () => {
    expect(isStillGoing(null, '2026-12-25T22:45:00Z', now, 'UTC')).toBe(true)
    expect(isStillGoing(null, '2026-12-25T18:00:00Z', now, 'UTC')).toBe(false)
  })

  it('keeps a finished one long enough to read its summary', () => {
    expect(isStillGoing('2026-12-26T00:10:00Z', '2026-12-25T20:00:00Z', now, 'UTC')).toBe(true)
    expect(isStillGoing('2026-12-25T23:15:00Z', '2026-12-25T22:45:00Z', now, 'UTC')).toBe(false)
  })

  it('has nothing to keep without sets', () => {
    expect(isStillGoing(null, undefined, now, 'UTC')).toBe(false)
  })

  it('is over in the morning, also when a set is added to it then', () => {
    // 05:59 and 06:00 in Bucharest
    expect(isStillGoing(null, '2026-12-26T03:50:00Z', new Date('2026-12-26T03:59:00Z'), 'Europe/Bucharest')).toBe(true)
    expect(isStillGoing(null, '2026-12-26T03:50:00Z', new Date('2026-12-26T04:00:00Z'), 'Europe/Bucharest')).toBe(false)
  })
})

describe('isAddedLater', () => {
  it('is false for a day planned ahead or logged on the day, wherever that is', () => {
    expect(isAddedLater('2026-12-25', '2026-12-20T09:00:00Z')).toBe(false)
    // The last minute of the day, 12 hours behind UTC
    expect(isAddedLater('2026-12-25', '2026-12-26T11:59:00.123456+00:00')).toBe(false)
  })

  it('is true once the day is over everywhere', () => {
    expect(isAddedLater('2026-12-25', '2026-12-26T12:00:00Z')).toBe(true)
  })
})

describe('pastDates', () => {
  it('lists the weekday from the first date up to yesterday', () => {
    // 2026-12-01 is a Tuesday, 2026-12-25 a Friday.
    expect(pastDates(1, '2026-12-01', '2026-12-25')).toEqual(['2026-12-01', '2026-12-08', '2026-12-15', '2026-12-22'])
    expect(pastDates(0, '2026-12-01', '2026-12-25')).toEqual(['2026-12-07', '2026-12-14', '2026-12-21'])
  })

  it('leaves today out, and has none when the first date is still to come', () => {
    expect(pastDates(4, '2026-12-14', '2026-12-25')).toEqual(['2026-12-18'])
    expect(pastDates(4, '2026-12-25', '2026-12-25')).toEqual([])
    expect(pastDates(0, '2026-12-28', '2026-12-25')).toEqual([])
  })
})

describe('workoutIds', () => {
  it('tells the same workout on two days apart', () => {
    expect(workoutIds(['Push', 'Rest Day', 'Push', 'Rest Day'])).toEqual(['Push 1', 'Rest Day 1', 'Push 2', 'Rest Day 2'])
  })

  it.each(WEEK_SPLITS)('gives the seven days of $name seven ids', ({ week }) => {
    expect(new Set(workoutIds(week)).size).toBe(7)
  })
})
