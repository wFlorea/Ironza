import 'server-only'
import Anthropic from '@anthropic-ai/sdk'
import { SCAN_INSTRUCTIONS, SCAN_SCHEMA, parseScan, scanRequest } from '@/lib/meal-scan'
import type { ScannedFood } from '@/lib/types'

/**
 * The Claude model that scans meal photos. To change it, put another id here, such as `claude-sonnet-5-6`
 * (https://platform.claude.com/docs/en/about-claude/models/overview), then try a few photos again.
 */
export const SCAN_MODEL = 'claude-haiku-5-5'
/** How hard it thinks: more is slower and costs more. */
const SCAN_EFFORT = 'low'
/** Room for its thinking and a long list of foods; also the most a single answer can cost. */
const MAX_ANSWER_TOKENS = 6000
const TIMEOUT = 25_000

/** Whether an API key is set (the `ANTHROPIC_API_KEY` env var). */
export const canScanMeals = () => Boolean(process.env.ANTHROPIC_API_KEY)

/**
 * The foods in a photo (a JPEG in base64); null when the AI gave no usable answer. Throws when the service can't be
 * reached or refuses the request, in which case nothing was scanned.
 */
export async function scanMeal(photo: string, note: string): Promise<ScannedFood[] | null> {
  return (await askForFoods(photo, note, SCAN_MODEL)).foods
}

/** `scanMeal` with any model, and what it used; `scan-test/` compares models with it. */
export async function askForFoods(photo: string, note: string, model: string): Promise<{ foods: ScannedFood[] | null; usage: Anthropic.Usage }> {
  const client = new Anthropic({ timeout: TIMEOUT, maxRetries: 1 })
  const response = await client.messages.create({
    model,
    max_tokens: MAX_ANSWER_TOKENS,
    output_config: { effort: SCAN_EFFORT, format: { type: 'json_schema', schema: SCAN_SCHEMA } },
    system: SCAN_INSTRUCTIONS,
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
  return { foods: response.stop_reason === 'end_turn' ? parseScan(text) : null, usage: response.usage }
}
