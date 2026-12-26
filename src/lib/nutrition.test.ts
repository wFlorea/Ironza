import { describe, expect, it } from 'vitest'
import {
  caloriesFromMacros,
  daysToGoal,
  goalsForCalories,
  hasOwnGoals,
  isGoalDate,
  macrosForCalories,
  nutritionFor,
  parseAmount,
  per100gOf,
  planCalories,
  planForDate,
  planForStats,
  recommendedGoals,
  safePlanCalories,
  sumNutrition,
  waterGoalMl,
  weeklyWeightChange,
} from './nutrition'
import type { BodyStats } from './types'

describe('waterGoalMl', () => {
  it('is 2 litres without a weight', () => {
    expect(waterGoalMl(null)).toBe(2000)
  })

  it('is about 35 ml per kg, in whole glasses', () => {
    // 70 × 35 = 2450 ml, 9.8 glasses
    expect(waterGoalMl(70)).toBe(2500)
  })

  it('stays between 1.5 and 4 litres', () => {
    expect(waterGoalMl(30)).toBe(1500)
    expect(waterGoalMl(150)).toBe(4000)
  })
})

describe('caloriesFromMacros', () => {
  it('counts 4 kcal per gram of protein and carbs and 9 per gram of fat', () => {
    expect(caloriesFromMacros({ protein: 10, carbs: 20, fat: 5 })).toBe(165)
  })
})

describe('macrosForCalories', () => {
  it('gives 2 g of protein per kg, a quarter of the calories from fat, and carbs for the rest', () => {
    expect(macrosForCalories(2000, 80)).toEqual({ protein: 160, carbs: 214, fat: 56 })
  })

  it('gives no carbs when protein and fat use up the calories', () => {
    expect(macrosForCalories(800, 150).carbs).toBe(0)
  })
})

describe('planCalories', () => {
  it('moves the maintenance by the pace, to the nearest hundred', () => {
    expect(planCalories(2800, 'maintain', 10)).toBe(2800)
    expect(planCalories(2800, 'cut', 10)).toBe(2500)
    expect(planCalories(2800, 'bulk', 15)).toBe(3200)
  })
})

describe('safePlanCalories', () => {
  it('leaves an ordinary cut alone', () => {
    expect(safePlanCalories(2800, 'cut', 10, 'male')).toBe(2500)
  })

  it('stops a cut at the lower limit', () => {
    expect(safePlanCalories(1700, 'cut', 20, 'male')).toBe(1500)
    expect(safePlanCalories(1400, 'cut', 20, 'female')).toBe(1200)
    expect(safePlanCalories(1400, 'cut', 20, null)).toBe(1200)
  })

  it('never suggests more than the maintenance for a cut', () => {
    expect(safePlanCalories(1100, 'cut', 10, 'female')).toBe(1100)
  })

  it('leaves maintaining and bulking alone', () => {
    expect(safePlanCalories(1100, 'maintain', 10, 'male')).toBe(1100)
    expect(safePlanCalories(1200, 'bulk', 10, 'male')).toBe(1300)
  })
})

describe('weeklyWeightChange', () => {
  it('is the weekly calorie difference over 7700 kcal a kg', () => {
    expect(weeklyWeightChange(2300, 2850)).toBeCloseTo(-0.5)
    expect(weeklyWeightChange(2850, 2850)).toBe(0)
  })
})

describe('goalsForCalories', () => {
  it('keeps the calories within the goal limits', () => {
    expect(goalsForCalories(300, 70).calories).toBe(500)
    expect(goalsForCalories(20_000, 70).calories).toBe(10_000)
  })

  it('caps each macro', () => {
    expect(goalsForCalories(20_000, 70).carbs).toBe(1000)
  })
})

describe('recommendedGoals', () => {
  const body: BodyStats = { weight: 80, height: 180, age: 30, sex: 'male', bodyFat: null, activity: 'moderate' }

  it('follows the maintenance and the plan', () => {
    expect(recommendedGoals(body, 'cut', 10)).toEqual({ calories: 2500, protein: 160, carbs: 310, fat: 69 })
  })

  it('is null until the stats are all there', () => {
    expect(recommendedGoals({ ...body, weight: null }, 'cut', 10)).toBeNull()
  })

  it('stops a steep cut at the lower limit', () => {
    // Maintenance 1400 kcal; a 20% cut would be 1100.
    const small: BodyStats = { weight: 55, height: 160, age: 40, sex: 'female', bodyFat: null, activity: 'sedentary' }
    expect(recommendedGoals(small, 'cut', 20)?.calories).toBe(1200)
  })
})

describe('hasOwnGoals', () => {
  const body: BodyStats = { weight: 80, height: 180, age: 30, sex: 'male', bodyFat: null, activity: 'moderate' }
  const none = { calories: null, protein: null, carbs: null, fat: null }
  // What `recommendedGoals` gives for this body and plan. If that changes, goals people saved before count as set by hand
  // and stop following their weight, so update the saved ones in the same release.
  const fromPlan = { calories: 2500, protein: 160, carbs: 310, fat: 69 }

  it('is false for goals that came from the plan', () => {
    expect(hasOwnGoals(fromPlan, body, 'cut', 10)).toBe(false)
  })

  it('is true once one of them was typed or cleared', () => {
    expect(hasOwnGoals({ ...fromPlan, calories: 2150 }, body, 'cut', 10)).toBe(true)
    expect(hasOwnGoals({ ...fromPlan, fat: null }, body, 'cut', 10)).toBe(true)
    expect(hasOwnGoals(none, body, 'cut', 10)).toBe(true)
  })

  it('takes any goal as typed while the stats are incomplete', () => {
    const incomplete = { ...body, weight: null }
    expect(hasOwnGoals({ ...none, calories: 2000 }, incomplete, 'maintain', 10)).toBe(true)
    expect(hasOwnGoals(none, incomplete, 'maintain', 10)).toBe(false)
  })
})

describe('isGoalDate', () => {
  it('takes tomorrow up to two years ahead', () => {
    expect(isGoalDate('2027-01-01', '2026-12-31')).toBe(true)
    expect(isGoalDate('2026-12-31', '2026-12-31')).toBe(false)
    expect(isGoalDate('2029-01-01', '2026-12-31')).toBe(false)
    expect(isGoalDate('soon', '2026-12-31')).toBe(false)
  })
})

describe('planForStats', () => {
  const body: BodyStats = { weight: 80, height: 180, age: 30, sex: 'male', bodyFat: null, activity: 'moderate' }
  const incomplete: BodyStats = { ...body, activity: null }

  it('follows a goal weight set before the stats were complete', () => {
    expect(planForStats(incomplete, body, 75, 'maintain')).toBe('cut')
    expect(planForStats(incomplete, body, 85, 'maintain')).toBe('bulk')
  })

  it('keeps a plan that was picked, and one from complete stats', () => {
    expect(planForStats(incomplete, body, 75, 'bulk')).toBe('bulk')
    expect(planForStats(body, { ...body, weight: 81 }, 75, 'maintain')).toBe('maintain')
    expect(planForStats(incomplete, body, null, 'maintain')).toBe('maintain')
  })
})

describe('planForDate', () => {
  // Maintenance 2800 kcal: the paces are 2700, 2500, 2400 and 2200 kcal, so 100, 300, 400 and 600 under it.
  const body: BodyStats = { weight: 80, height: 180, age: 30, sex: 'male', bodyFat: null, activity: 'moderate' }
  const today = '2026-12-23'

  it('picks the gentlest pace that gets there in time', () => {
    // 2 kg is 15,400 kcal: 154, 52, 39 or 26 days.
    expect(daysToGoal(body, 78, 'cut', 10)).toBe(52)
    expect(planForDate(body, 78, '2027-06-01', today, 'maintain', 10)).toEqual({ plan: 'cut', pace: 5 })
    expect(planForDate(body, 78, '2027-02-20', today, 'maintain', 10)).toEqual({ plan: 'cut', pace: 10 })
    expect(planForDate(body, 78, '2027-02-05', today, 'maintain', 10)).toEqual({ plan: 'cut', pace: 15 })
  })

  it('goes no faster than the quickest pace when the date is too soon', () => {
    expect(planForDate(body, 60, '2027-01-01', today, 'maintain', 10)).toEqual({ plan: 'cut', pace: 20 })
  })

  it('bulks towards a higher weight', () => {
    expect(planForDate(body, 82, '2027-12-01', today, 'maintain', 10)).toEqual({ plan: 'bulk', pace: 5 })
  })

  it('doesn’t turn a cut into a bulk once it’s past the goal', () => {
    expect(planForDate(body, 81, '2027-06-01', today, 'cut', 20)).toEqual({ plan: 'cut', pace: 5 })
  })

  it('picks no steeper pace than the lower limit on calories makes useful', () => {
    // Maintenance 1400 kcal: 15% and 20% both stop at 1200.
    const small: BodyStats = { weight: 55, height: 160, age: 40, sex: 'female', bodyFat: null, activity: 'sedentary' }
    expect(planForDate(small, 50, '2027-01-01', today, 'maintain', 20)).toEqual({ plan: 'cut', pace: 15 })
  })

  it('leaves the plan alone without a date to come', () => {
    expect(planForDate(body, 78, today, today, 'bulk', 15)).toEqual({ plan: 'bulk', pace: 15 })
    expect(planForDate(body, 78, null, today, 'bulk', 15)).toEqual({ plan: 'bulk', pace: 15 })
    expect(planForDate(body, null, '2027-06-01', today, 'bulk', 15)).toEqual({ plan: 'bulk', pace: 15 })
  })
})

describe('sumNutrition', () => {
  it('adds the foods up', () => {
    expect(sumNutrition([])).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0 })
    expect(
      sumNutrition([
        { calories: 100, protein: 5, carbs: 10, fat: 2 },
        { calories: 50, protein: 1, carbs: 4, fat: 3 },
      ])
    ).toEqual({ calories: 150, protein: 6, carbs: 14, fat: 5 })
  })
})

describe('nutritionFor and per100gOf', () => {
  const apple = { calories: 52, protein: 1, carbs: 14, fat: 0.2 }

  it('scales from 100 g, to whole kcal and 0.1 g', () => {
    expect(nutritionFor(apple, 150)).toEqual({ calories: 78, protein: 1.5, carbs: 21, fat: 0.3 })
  })

  it('works back to 100 g', () => {
    expect(per100gOf({ calories: 78, protein: 1.5, carbs: 21, fat: 0.3 }, 150)).toEqual({
      calories: 52,
      protein: 1,
      carbs: 14,
      fat: expect.closeTo(0.2),
    })
  })
})

describe('parseAmount', () => {
  it('is null for an empty field', () => {
    expect(parseAmount('')).toBeNull()
    expect(parseAmount('  ')).toBeNull()
  })

  it('reads a dot or a comma as the decimal point', () => {
    expect(parseAmount('12')).toBe(12)
    expect(parseAmount(' 12.5 ')).toBe(12.5)
    expect(parseAmount('12,5')).toBe(12.5)
    expect(parseAmount('.5')).toBe(0.5)
  })

  it('is NaN for anything else', () => {
    expect(parseAmount('abc')).toBeNaN()
    expect(parseAmount('1.2.3')).toBeNaN()
    expect(parseAmount('-5')).toBeNaN()
  })
})
