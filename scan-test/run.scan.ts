// Scans every meal in meals.json with the app's own prompt and writes the scores to results.md. See README.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { it } from 'vitest'
import { askForFoods } from '@/lib/data/meal-scan'
import allMeals from './meals.json'
import { type Meal, type Scan, score } from './score'
import { VARIANTS, type Variant } from './variants'

/** Dollars per million tokens, in and out (https://platform.claude.com/docs/en/about-claude/pricing). */
const PRICES: Record<string, [number, number]> = {
  'claude-haiku-5-5': [0.1, 0.5],
  'claude-sonnet-5-6': [2, 10],
  'claude-opus-5-6': [4, 20],
}
const repeats = Number(process.env.SCAN_TEST_REPEATS || 3)
const maxDollars = Number(process.env.SCAN_TEST_MAX_USD || 3)
const meals: Meal[] = allMeals.slice(0, Number(process.env.SCAN_TEST_MEALS || allMeals.length))
const AT_ONCE = 3
const TRIES = 3

const percent = (value: number) => `${Math.round(value * 100)}%`
let spent = 0

async function scan(meal: Meal, { weighed, ...settings }: Variant): Promise<Scan> {
  const photo = readFileSync(new URL(`./photos/${meal.id}.jpg`, import.meta.url)).toString('base64')
  for (let attempt = 1; ; attempt++) {
    try {
      const { foods, usage } = await askForFoods(photo, '', weighed ? meal.grams : null, settings)
      const [input, output] = PRICES[settings.model]
      spent += (usage.input_tokens * input + usage.output_tokens * output) / 1e6
      if (!foods) return null
      return {
        calories: Math.round(foods.reduce((sum, food) => sum + (food.per100g.calories * food.grams) / 100, 0)),
        grams: foods.reduce((sum, food) => sum + food.grams, 0),
        foods: foods.map((food) => `${food.name} ${food.grams}`).join(', '),
      }
    } catch (error) {
      if (attempt === TRIES) throw error
      await new Promise((resolve) => setTimeout(resolve, 15_000 * attempt))
    }
  }
}

it('scans the weighed meals', { timeout: 60 * 60_000 }, async () => {
  const unknown = VARIANTS.find((variant) => !PRICES[variant.model])
  if (unknown) throw new Error(`Add the price of ${unknown.model} to PRICES first.`)

  const rows: string[] = []
  const details: string[] = []
  let stopped = false
  for (const variant of VARIANTS) {
    const before = spent
    const scans = new Map<string, Scan[]>(meals.map((meal) => [meal.id, []]))
    const queue = Array.from({ length: repeats }, () => meals).flat()
    const times: number[] = []
    const worker = async () => {
      for (let meal = queue.shift(); meal; meal = queue.shift()) {
        if (spent >= maxDollars) {
          stopped = true
          return
        }
        const start = Date.now()
        scans.get(meal.id)!.push(await scan(meal, variant))
        times.push(Date.now() - start)
      }
    }
    await Promise.all(Array.from({ length: AT_ONCE }, worker))

    const result = score(meals, scans)
    const seconds = times.reduce((sum, time) => sum + time, 0) / times.length / 1000
    rows.push(
      `| ${variant.name} | ${percent(result.calorieError)} | ${Math.round(result.calorieMiss)} kcal | ${percent(result.calorieLean)} | ${percent(result.within20)} | ${percent(result.gramError)} | ${percent(result.spread)} | ${result.answers} (${result.failed} failed) | ${seconds.toFixed(1)} s | $${(spent - before).toFixed(2)} |`
    )
    details.push(
      `<details><summary>${variant.name}, meal by meal</summary>\n\n| Weighed | Scans (kcal) | Foods weighed | Foods in the first scan |\n|---|---|---|---|`,
      ...meals.map((meal) => {
        const all = scans.get(meal.id)!
        const weighed = meal.foods.slice(0, 6).map((food) => `${food.name} ${food.grams}`).join(', ')
        return `| ${meal.calories} kcal, ${meal.grams} g | ${all.map((one) => one?.calories ?? 'failed').join(', ')} | ${weighed} | ${all[0]?.foods.replaceAll('|', '/') ?? ''} |`
      }),
      '\n</details>\n'
    )
  }

  const report = [
    `**Photo scan test:** ${meals.length} weighed meals, ${repeats} scans each, $${spent.toFixed(2)} spent${stopped ? ` (stopped early at the $${maxDollars} limit)` : ''}.`,
    '',
    '| Settings | Typical calorie error | Average miss | Leans | Within 20% | Typical gram error | Spread between repeat scans | Scans | Time each | Cost |',
    '|---|---|---|---|---|---|---|---|---|---|',
    ...rows,
    '',
    ...details,
  ].join('\n')
  writeFileSync(new URL('./results.md', import.meta.url), report)
  console.info(report)
})
