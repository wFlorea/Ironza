'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { findCommonFood } from '@/lib/foods-data'
import { nutritionFor, per100gOf } from '@/lib/nutrition'
import type { CatalogFood, FoodEntry, FoodItem, IsoDate, Meal, PhotoScanAccess, SavedMeal } from '@/lib/types'
import { AddProductForm } from './AddProductForm'
import { BarcodeScan } from './BarcodeScan'
import { FoodForm } from './FoodForm'
import { FoodSearch } from './FoodSearch'
import { PortionForm } from './PortionForm'
import { SavedMealList } from './SavedMealList'

// Only downloaded when it's opened, so it doesn't slow the food page down.
const MealScan = dynamic(() => import('./MealScan').then((module) => module.MealScan), {
  ssr: false,
  loading: () => <p className="py-16 text-center text-sm text-muted">Loading…</p>,
})

/** Where the sheet is: searching, scanning a barcode or a meal photo, adding a product, picking an amount of a database food, or typing a food in by hand. */
type View =
  | { step: 'search' }
  | { step: 'scan' }
  | { step: 'photo' }
  | { step: 'add-product'; barcode: string; name: string }
  | { step: 'portion'; food: CatalogFood; grams?: number }
  | { step: 'manual'; prefill?: FoodItem; name?: string }

/** A logged food as a database food again, so its amount can be changed. */
function catalogFoodOf(food: FoodItem & { grams: number }): CatalogFood {
  // The common food it came from has the exact values; the totals do for the rest.
  const common = findCommonFood(food.name)
  if (common && Math.abs(nutritionFor(common.per100g, food.grams).calories - food.calories) <= 1) return common
  return { id: `logged-${food.name}`, name: food.name, per100g: per100gOf(food, food.grams) }
}

function viewOf(food: FoodItem): View {
  return food.grams === null
    ? { step: 'manual', prefill: food }
    : { step: 'portion', food: catalogFoodOf({ ...food, grams: food.grams }), grams: food.grams }
}

/** The add-food sheet: search the food database, then pick how much; or edit a logged food. */
export function FoodSheet({
  date,
  meal,
  entry,
  recentFoods,
  savedMeals,
  photoScan,
  onSaved,
  onDelete,
}: {
  date: IsoDate
  meal: Meal
  entry?: FoodEntry
  recentFoods: FoodItem[]
  savedMeals: SavedMeal[]
  photoScan: PhotoScanAccess
  onSaved: (id: string | null) => void
  onDelete?: () => void
}) {
  const [view, setView] = useState<View>(entry ? viewOf(entry) : { step: 'search' })
  const [query, setQuery] = useState('')
  const back = entry ? undefined : () => setView({ step: 'search' })

  if (view.step === 'portion') {
    return (
      <PortionForm
        date={date}
        meal={meal}
        food={view.food}
        entry={entry}
        initialGrams={view.grams}
        onBack={back}
        onSaved={onSaved}
        onDelete={onDelete}
      />
    )
  }

  if (view.step === 'manual') {
    return (
      <FoodForm
        date={date}
        meal={meal}
        entry={entry}
        prefill={view.prefill}
        initialName={view.name}
        onBack={back}
        onSaved={onSaved}
        onDelete={onDelete}
      />
    )
  }

  if (view.step === 'scan') {
    return (
      <BarcodeScan
        onBack={() => setView({ step: 'search' })}
        onFound={(food) => setView({ step: 'portion', food })}
        onManual={(name) => setView({ step: 'manual', name })}
        onAddProduct={(barcode, name) => setView({ step: 'add-product', barcode, name })}
      />
    )
  }

  if (view.step === 'photo') {
    return (
      <MealScan
        date={date}
        meal={meal}
        hasConsent={photoScan.consent}
        onBack={() => setView({ step: 'search' })}
        onSaved={() => onSaved(null)}
      />
    )
  }

  if (view.step === 'add-product') {
    return (
      <AddProductForm
        barcode={view.barcode}
        initialName={view.name}
        onBack={() => setView({ step: 'scan' })}
        onSubmitted={(food) => setView({ step: 'portion', food })}
      />
    )
  }

  return (
    <FoodSearch
      query={query}
      onQueryChange={setQuery}
      recentFoods={recentFoods}
      saved={savedMeals.length > 0 && <SavedMealList savedMeals={savedMeals} date={date} meal={meal} onLogged={() => onSaved(null)} />}
      onPick={(food) => setView({ step: 'portion', food })}
      onPickRecent={(food) => setView(viewOf(food))}
      onManual={() => setView({ step: 'manual', name: query.trim() })}
      onScan={() => setView({ step: 'scan' })}
      onPhoto={photoScan.available ? () => setView({ step: 'photo' }) : undefined}
    />
  )
}
