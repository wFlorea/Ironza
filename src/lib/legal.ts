// Who runs the app, and the consents people give. The legal pages themselves are /privacy, /terms and /licences.

export const OPERATOR = {
  name: 'Nedelcu Florin Cristian',
  email: 'cristiannedelcu321@gmail.com',
  country: 'Romania',
} as const

/** Shown on the legal pages. Change both when their text changes. */
export const LEGAL_UPDATED = '26 December 2026'
/** Saved with each account, so we can tell which terms it accepted. */
export const LEGAL_VERSION = '2026-12-26'

/**
 * When the user agreed that we keep their body details (health data under the GDPR, which needs explicit consent).
 * Kept in the account's user_metadata, so it goes with the account.
 */
export const HEALTH_CONSENT_KEY = 'health_consent_at'

/** When the user agreed that their meal photos are sent to the AI service that scans them; kept the same way. */
export const PHOTO_CONSENT_KEY = 'photo_scan_consent_at'

export type ConsentKey = typeof HEALTH_CONSENT_KEY | typeof PHOTO_CONSENT_KEY

function hasConsent(metadata: Record<string, unknown> | undefined, key: ConsentKey): boolean {
  return typeof metadata?.[key] === 'string'
}

export function hasHealthConsent(metadata: Record<string, unknown> | undefined): boolean {
  return hasConsent(metadata, HEALTH_CONSENT_KEY)
}

export function hasPhotoConsent(metadata: Record<string, unknown> | undefined): boolean {
  return hasConsent(metadata, PHOTO_CONSENT_KEY)
}
