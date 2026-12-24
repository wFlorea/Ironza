import { SCAN_SETTINGS, type ScanSettings } from '@/lib/data/meal-scan'

const LARGE = 'Large portions are often guessed too low, so look at height and depth too.'
if (!SCAN_SETTINGS.instructions.includes(LARGE)) throw new Error('The instructions changed, so this variant needs updating.')
/** Sizes from what is on the plate instead of a usual serving. */
const visible = SCAN_SETTINGS.instructions.replace(
  LARGE,
  'Estimate what is really on this plate, not a usual serving: a few bites weigh 20 to 50 g, and a heaped plate can weigh over 500 g. When pieces of a food stick out from under or between others, count the hidden part too.'
)

/** The settings to compare. */
export const VARIANTS: (ScanSettings & { name: string })[] = [
  { ...SCAN_SETTINGS, name: 'Sizes from the plate', instructions: visible },
  { ...SCAN_SETTINGS, name: 'More thinking', effort: 'medium' },
  { ...SCAN_SETTINGS, name: 'Both', effort: 'medium', instructions: visible },
]
