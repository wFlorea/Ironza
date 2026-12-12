import { describe, expect, it } from 'vitest'
import { PIECES, gramsOf, nearestCount, piecesIn, usualSize } from './food-pieces'
import { COMMON_FOODS, findCommonFood } from './foods-data'

const COUNTS = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6]

describe('PIECES', () => {
  it('only names foods that are in the list', () => {
    const names = new Set(COMMON_FOODS.map((food) => food.name))
    expect(Object.keys(PIECES).filter((name) => !names.has(name))).toEqual([])
  })

  it('reaches the foods themselves', () => {
    expect(findCommonFood('Banana')?.pieces).toBe(PIECES['Banana'])
    expect(findCommonFood('Olive oil')?.pieces).toBeUndefined()
  })

  it('lists sizes from small to large', () => {
    for (const [name, { sizes }] of Object.entries(PIECES)) {
      const grams = sizes.map((size) => size.grams)
      expect(grams, name).toEqual([...grams].sort((a, b) => a - b))
    }
  })

  it('grades eggs as S, M, L and XL', () => {
    for (const name of ['Egg', 'Egg (hard-boiled)', 'Egg (fried)', 'Egg (poached)', 'Egg white', 'Egg yolk', 'Scrambled eggs']) {
      expect(PIECES[name]?.sizes.map((size) => size.label), name).toEqual(['S', 'M', 'L', 'XL'])
    }
  })
})

describe('usualSize', () => {
  it('is medium when there are sizes, and the only one otherwise', () => {
    expect(usualSize(PIECES['Egg']).label).toBe('M')
    expect(usualSize(PIECES['Banana']).label).toBe('Medium')
    expect(usualSize(PIECES['White bread']).grams).toBe(29)
  })
})

describe('gramsOf', () => {
  it('is the weight of a number of pieces, to 0.1 g', () => {
    expect(gramsOf(2, { label: 'M', grams: 51 })).toBe(102)
    expect(gramsOf(3, { label: '', grams: 18.7 })).toBe(56.1)
  })
})

describe('nearestCount', () => {
  it('rounds a weight to half pieces, and never to none', () => {
    expect(nearestCount(100, { label: 'M', grams: 51 })).toBe(2)
    expect(nearestCount(80, { label: 'M', grams: 51 })).toBe(1.5)
    expect(nearestCount(1, { label: 'M', grams: 51 })).toBe(0.5)
  })
})

describe('piecesIn', () => {
  it('reads a logged weight back as the pieces it was', () => {
    for (const [name, pieces] of Object.entries(PIECES)) {
      for (const count of COUNTS) {
        const size = usualSize(pieces)
        expect(piecesIn(gramsOf(count, size), pieces), `${count} × ${name}`).toEqual({ count, size })
      }
    }
  })

  it('tells the egg sizes apart', () => {
    for (const size of PIECES['Egg'].sizes) {
      for (const count of COUNTS) {
        expect(piecesIn(gramsOf(count, size), PIECES['Egg']), `${count} × ${size.label}`).toEqual({ count, size })
      }
    }
  })

  it('is null for a weight that is not a number of pieces', () => {
    expect(piecesIn(100, PIECES['Egg'])).toBeNull()
    expect(piecesIn(0, PIECES['Egg'])).toBeNull()
  })

  it('takes a large or odd count of something small for a plain weight', () => {
    expect(piecesIn(150, PIECES['Strawberries'])).toBeNull()
    expect(piecesIn(100, PIECES['Brazil nuts'])).toEqual({ count: 20, size: { label: '', grams: 5 } })
    expect(piecesIn(150, PIECES['Brazil nuts'])).toBeNull()
  })
})
