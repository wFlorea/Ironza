import { expect, it } from 'vitest'
import { score } from './score'

const meal = (id: string) => ({ id, calories: 500, grams: 400, foods: [] })
const scan = (calories: number, grams = 400) => ({ calories, grams, foods: '' })

it('scores the error, the lean, the failures and how far repeat scans are apart', () => {
  const result = score([meal('a'), meal('b')], new Map([['a', [scan(400), scan(600), null]], ['b', [scan(250, 200), scan(250, 200)]]]))
  expect(result).toMatchObject({ answers: 4, failed: 1, within20: 0.5, calorieMiss: 175 })
  expect(result.calorieError).toBeCloseTo(0.35)
  expect(result.calorieLean).toBeCloseTo(-0.35)
  expect(result.gramError).toBeCloseTo(0.25)
  expect(result.spread).toBeCloseTo(0.2)
})
