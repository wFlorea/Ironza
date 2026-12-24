// Scores photo scans against meals that were weighed.

export interface Meal {
  id: string
  calories: number
  grams: number
  foods: { name: string; grams: number }[]
}

/** One scan of one meal; null when the AI gave no usable answer. */
export type Scan = { calories: number; grams: number; foods: string } | null

export function median(values: number[]): number {
  if (values.length === 0) return NaN
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

export function score(meals: Meal[], scans: Map<string, Scan[]>) {
  const answers = meals.flatMap((meal) => (scans.get(meal.id) ?? []).flatMap((scan) => (scan ? [{ meal, scan }] : [])))
  const off = (key: 'calories' | 'grams') => answers.map(({ meal, scan }) => (scan[key] - meal[key]) / meal[key])
  // How far repeat scans of one photo are apart, as a share of their average.
  const spreads = meals.flatMap((meal) => {
    const calories = (scans.get(meal.id) ?? []).flatMap((scan) => (scan ? [scan.calories] : []))
    const average = calories.reduce((sum, value) => sum + value, 0) / calories.length
    return calories.length > 1 && average > 0 ? [(Math.max(...calories) - Math.min(...calories)) / average] : []
  })
  const calories = off('calories')
  return {
    answers: answers.length,
    failed: [...scans.values()].flat().length - answers.length,
    calorieError: median(calories.map(Math.abs)),
    /** The average miss in kcal, which counts big misses more. */
    calorieMiss: answers.reduce((sum, { meal, scan }) => sum + Math.abs(scan.calories - meal.calories), 0) / answers.length,
    calorieLean: median(calories),
    gramError: median(off('grams').map(Math.abs)),
    within20: calories.filter((value) => Math.abs(value) <= 0.2).length / calories.length,
    spread: median(spreads),
  }
}
