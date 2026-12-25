import 'server-only'
import Anthropic from '@anthropic-ai/sdk'
import { SCAN_INSTRUCTIONS, SCAN_SCHEMA, parseScan, scanRequest } from '@/lib/meal-scan'
import type { ScannedFood } from '@/lib/types'

/**
 * The Claude model that scans meal photos. To change it, put another id here, such as `claude-sonnet-5-6`
 * (https://platform.claude.com/docs/en/about-claude/models/overview), then compare the scores with `scan-test/`.
 */
const SCAN_MODEL = 'claude-haiku-5-5'
/** For meals whose weight is known: better at telling foods apart, but it guesses portions too big without a weight. */
const STRONG_MODEL = 'claude-sonnet-5-6'
/** How hard it thinks: more is slower and costs more. */
const SCAN_EFFORT: ScanSettings['effort'] = 'low'
/** Room for its thinking and a long list of foods; also the most a single answer can cost. */
const MAX_ANSWER_TOKENS = 6000
const TIMEOUT = 25_000

export interface ScanSettings {
  model: string
  effort: 'low' | 'medium' | 'high'
  instructions: string
}
/** What the app scans with, and what it scans weighed meals with. */
export const SCAN_SETTINGS: ScanSettings = { model: SCAN_MODEL, effort: SCAN_EFFORT, instructions: SCAN_INSTRUCTIONS }
export const STRONG_SCAN_SETTINGS: ScanSettings = { ...SCAN_SETTINGS, model: STRONG_MODEL }

/** Whether an API key is set (the `ANTHROPIC_API_KEY` env var). */
export const canScanMeals = () => Boolean(process.env.ANTHROPIC_API_KEY)

/**
 * The foods in a photo (a JPEG in base64), fitted to their total `weight` in grams if it's known; null when the AI gave no usable answer. Throws when the service can't be
 * reached or refuses the request, in which case nothing was scanned.
 */
export async function scanMeal(photo: string, note: string, weight: number | null, strong: boolean): Promise<ScannedFood[] | null> {
  return (await askForFoods(photo, note, weight, strong ? STRONG_SCAN_SETTINGS : SCAN_SETTINGS)).foods
}

/** `scanMeal` with any settings, and what it used; `scan-test/` compares settings with it. */
export async function askForFoods(
  photo: string,
  note: string,
  weight: number | null,
  { model, effort, instructions }: ScanSettings
): Promise<{ foods: ScannedFood[] | null; usage: Anthropic.Usage }> {
  const client = new Anthropic({ timeout: TIMEOUT, maxRetries: 1 })
  const response = await client.messages.create({
    model,
    max_tokens: MAX_ANSWER_TOKENS,
    output_config: { effort, format: { type: 'json_schema', schema: SCAN_SCHEMA } },
    system: instructions,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: photo } },
          { type: 'text', text: scanRequest(note) },
        ],
      },
    ],
  })
  // For checking what scans really cost; nothing about the meal or the person.
  const { input_tokens, output_tokens } = response.usage
  console.info('scanMeal:', response.model, response.stop_reason, `${input_tokens} in, ${output_tokens} out`)

  // Anything else is a refusal or an answer that was cut off.
  const text = response.content.map((block) => (block.type === 'text' ? block.text : '')).join('')
  return { foods: response.stop_reason === 'end_turn' ? parseScan(text, weight) : null, usage: response.usage }
}
