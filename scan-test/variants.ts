import { SCAN_SETTINGS, type ScanSettings } from '@/lib/data/meal-scan'

/** The settings to compare. Add others next to the current ones, such as `{ ...SCAN_SETTINGS, name: 'More thinking', effort: 'medium' }`. */
export const VARIANTS: (ScanSettings & { name: string })[] = [{ ...SCAN_SETTINGS, name: 'Now' }]
