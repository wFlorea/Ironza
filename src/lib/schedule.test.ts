import { describe, expect, it } from 'vitest'
import { isStillGoing, pastDates } from './schedule'

describe('isStillGoing', () => {
  const now = new Date('2026-12-26T00:30:00Z')

  it('keeps a workout from before midnight while sets were added lately', () => {
    expect(isStillGoing(null, '2026-12-25T22:45:00Z', now)).toBe(true)
    expect(isStillGoing(null, '2026-12-25T18:00:00Z', now)).toBe(false)
  })

  it('keeps a finished one long enough to read its summary', () => {
    expect(isStillGoing('2026-12-26T00:10:00Z', '2026-12-25T20:00:00Z', now)).toBe(true)
    expect(isStillGoing('2026-12-25T23:15:00Z', '2026-12-25T22:45:00Z', now)).toBe(false)
  })

  it('has nothing to keep without sets', () => {
    expect(isStillGoing(null, undefined, now)).toBe(false)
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
