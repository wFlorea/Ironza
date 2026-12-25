import { describe, expect, it } from 'vitest'
import { findCommonFood } from './foods-data'
import { MAX_SCANNED_FOODS, SCAN_INSTRUCTIONS, checkWeight, isScanPhoto, parseScan, scanRequest } from './meal-scan'

const curry = { name: 'Green curry', listName: '', grams: 310.4, calories: 120, protein: 7, carbs: 6, fat: 8 }
const answer = (...foods: unknown[]) => JSON.stringify({ foods })

describe('parseScan', () => {
  it("uses the built-in list's nutrition for a food on it, not the AI's", () => {
    const rice = findCommonFood('White rice (cooked)')!
    expect(parseScan(answer({ ...curry, name: 'Rice', listName: 'White rice (cooked)', grams: 200 }))).toEqual([
      { name: 'White rice (cooked)', grams: 200, per100g: rice.per100g, estimated: false, alternatives: [] },
    ])
  })

  it("keeps the AI's estimate for a food that isn't on it, also when it made up the list name", () => {
    const expected = { name: 'Green curry', grams: 310, per100g: { calories: 120, protein: 7, carbs: 6, fat: 8 }, estimated: true, alternatives: [] }
    expect(parseScan(answer(curry))).toEqual([expected])
    expect(parseScan(answer({ ...curry, listName: 'Thai green curry' }))).toEqual([expected])
  })

  it('offers what else a food could be, each once and at most two', () => {
    const alfredo = { ...curry, name: 'Alfredo', listName: 'Alfredo sauce' }
    const others = [alfredo, { ...curry, name: 'green curry' }, alfredo, { ...curry, name: 'Korma', calories: 5000 }, { ...curry, name: 'Red curry' }, { ...curry, name: 'Massaman' }]
    const food = parseScan(answer({ ...curry, alternatives: others }))?.[0]
    expect(food?.alternatives.map(({ name, estimated }) => [name, estimated])).toEqual([
      ['Alfredo sauce', false],
      ['Red curry', true],
    ])
  })

  it('leaves out foods that can’t be right', () => {
    expect(parseScan(answer({ ...curry, grams: 0 }, { ...curry, calories: 2000 }, { ...curry, name: ' ' }, { ...curry, fat: 'lots' }, null))).toEqual([])
  })

  it('caps the weight and the number of foods', () => {
    expect(parseScan(answer({ ...curry, grams: 90_000 }))?.[0].grams).toBe(5000)
    expect(parseScan(answer(...Array(50).fill(curry)))).toHaveLength(MAX_SCANNED_FOODS)
  })

  it('makes the grams add up to a known weight, without the drinks and the foods it leaves out', () => {
    const tea = { ...curry, name: 'Sweet tea', grams: 250, drink: true }
    const foods = answer({ ...curry, grams: 300 }, { ...curry, name: 'Naan', grams: 100 }, tea, { ...curry, name: 'Bad', calories: 5000 })
    expect(parseScan(foods, 600)?.map((food) => food.grams)).toEqual([450, 150, 250])
    expect(parseScan(foods)?.map((food) => food.grams)).toEqual([300, 100, 250])
    expect(parseScan(answer(tea), 600)?.map((food) => food.grams)).toEqual([250])
    expect(parseScan(answer(), 600)).toEqual([])
  })

  it('tells an unreadable answer from a photo without food', () => {
    expect(parseScan(answer())).toEqual([])
    expect(parseScan('{"foods": [')).toBeNull()
    expect(parseScan('null')).toBeNull()
    expect(parseScan('{}')).toBeNull()
  })
})

describe('checkWeight', () => {
  it('takes a sensible weight or none', () => {
    expect(checkWeight(450.5)).toBe(450.5)
    expect(checkWeight(null)).toBeNull()
    expect(checkWeight(undefined)).toBeNull()
    for (const wrong of [0, -5, 90_000, NaN, '450']) expect(checkWeight(wrong)).toBeUndefined()
  })
})

describe('isScanPhoto', () => {
  it('only takes a JPEG in base64 of a sensible size', () => {
    expect(isScanPhoto('/9j/4AAQSkZJRg==')).toBe(true)
    expect(isScanPhoto('iVBORw0KGgo=')).toBe(false)
    expect(isScanPhoto('/9j/<script>')).toBe(false)
    expect(isScanPhoto(`/9j/${'A'.repeat(2_000_000)}`)).toBe(false)
    expect(isScanPhoto(undefined)).toBe(false)
  })
})

describe('what the AI is asked', () => {
  it('only points to foods that are on the list', () => {
    const rules = SCAN_INSTRUCTIONS.split('Food list:')[0]
    const named = [...rules.matchAll(/"([^"]+)"/g)].map((match) => match[1])
    expect(named).toEqual(expect.arrayContaining(['Chicken tenders, breaded', 'Mushroom cream sauce']))
    for (const name of named) expect(findCommonFood(name), name).toBeDefined()
  })

  it('holds the food list, and the note only when there is one', () => {
    expect(SCAN_INSTRUCTIONS).toContain('\nWhite rice (cooked)\n')
    expect(scanRequest('')).not.toContain('note')
    expect(scanRequest('200 g "chicken"')).toContain('"200 g \\"chicken\\""')
  })
})
