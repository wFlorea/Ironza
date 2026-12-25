import { SCAN_SETTINGS, STRONG_SCAN_SETTINGS, type ScanSettings } from '@/lib/data/meal-scan'

export interface Variant extends ScanSettings {
  name: string
  /** Gives the scan the total weight of the food, as people can in the app. */
  weighed: boolean
}

/** The settings to compare: first what the app uses. Add others next to them, such as `{ ...SCAN_SETTINGS, name: 'More thinking', weighed: false, effort: 'medium' }`. */
export const VARIANTS: Variant[] = [
  { ...SCAN_SETTINGS, name: 'Now, no weight', weighed: false },
  { ...STRONG_SCAN_SETTINGS, name: 'Now, weighed', weighed: true },
]
