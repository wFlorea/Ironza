import { describe, expect, it } from 'vitest'
import { pageDirection, tabPath } from './navigation'

describe('tabPath', () => {
  it('puts pages opened from Profile under the Profile tab', () => {
    expect(tabPath('/settings')).toBe('/profile')
    expect(tabPath('/progress/ex-001')).toBe('/profile')
    expect(tabPath('/workouts/2026-12-18')).toBe('/profile')
  })

  it('leaves the tabs themselves alone', () => {
    expect(tabPath('/food')).toBe('/food')
  })
})

describe('pageDirection', () => {
  it('treats a switch to another tab as sideways', () => {
    expect(pageDirection('/dashboard', '/food')).toBe('tab')
    expect(pageDirection('/settings', '/dashboard')).toBe('tab')
  })

  it('goes forward to a page deeper in the same tab', () => {
    expect(pageDirection('/profile', '/progress')).toBe('forward')
    expect(pageDirection('/progress', '/progress/ex-001')).toBe('forward')
  })

  it('goes back to a page higher in the same tab', () => {
    expect(pageDirection('/progress/ex-001', '/progress')).toBe('back')
    expect(pageDirection('/settings', '/profile')).toBe('back')
  })

  it('treats pages at the same depth as sideways', () => {
    expect(pageDirection('/progress', '/settings')).toBe('tab')
  })
})
