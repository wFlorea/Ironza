import { describe, expect, it } from 'vitest'
import { HEALTH_CONSENT_KEY, PHOTO_CONSENT_KEY, hasHealthConsent, hasPhotoConsent } from './legal'

describe('hasHealthConsent', () => {
  it('is true once a consent date is saved', () => {
    expect(hasHealthConsent({ [HEALTH_CONSENT_KEY]: '2026-11-09T10:00:00.000Z' })).toBe(true)
  })

  it('is false without one, or after it was withdrawn', () => {
    expect(hasHealthConsent(undefined)).toBe(false)
    expect(hasHealthConsent({ name: 'Sam' })).toBe(false)
    expect(hasHealthConsent({ [HEALTH_CONSENT_KEY]: null })).toBe(false)
  })
})

describe('hasPhotoConsent', () => {
  it('is its own consent, apart from the one for body details', () => {
    expect(hasPhotoConsent({ [PHOTO_CONSENT_KEY]: '2026-12-24T10:00:00.000Z' })).toBe(true)
    expect(hasPhotoConsent({ [HEALTH_CONSENT_KEY]: '2026-12-24T10:00:00.000Z' })).toBe(false)
    expect(hasPhotoConsent({ [PHOTO_CONSENT_KEY]: null })).toBe(false)
  })
})
