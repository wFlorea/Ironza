'use client'

import { useId, useState, useTransition, type FormEvent } from 'react'
import { ChevronLeft, Trash2 } from 'lucide-react'
import { Alert } from '@/components/ui/Card'
import { SubmitButton } from '@/components/ui/SubmitButton'
import { buttonStyles, inputStyles, pillStyles } from '@/components/ui/styles'
import { attempt } from '@/lib/attempt'
import { gramsOf, nearestCount, piecesIn, usualSize } from '@/lib/food-pieces'
import { formatGrams, formatKcal } from '@/lib/format'
import { MACROS, MAX_FOOD_GRAMS, MAX_FOOD_NAME_LENGTH, MEAL_LABELS, nutritionFor, parseAmount } from '@/lib/nutrition'
import type { CatalogFood, FoodEntry, FoodItem, IsoDate, Meal, PieceSize } from '@/lib/types'
import { addFoodEntry, updateFoodEntry } from './actions'
import { MealPicker } from './FoodForm'

/** The amount to start from: the pieces a logged weight was, one piece of a food people count, or a weight. */
function startingAmount({ pieces }: CatalogFood, grams?: number): { amount: string; size: PieceSize | null } {
  if (pieces && grams === undefined) return { amount: '1', size: usualSize(pieces) }
  const counted = pieces && grams !== undefined ? piecesIn(grams, pieces) : null
  return counted ? { amount: String(counted.count), size: counted.size } : { amount: String(grams ?? 100), size: null }
}

/** Logs a food from the database by weight or by the piece, with its calories and macros worked out live. */
export function PortionForm({
  date,
  meal: initialMeal,
  food,
  entry,
  initialGrams,
  onBack,
  onSaved,
  onDelete,
}: {
  date: IsoDate
  meal: Meal
  food: CatalogFood
  /** The logged food being edited. */
  entry?: FoodEntry
  /** The weight to start from; otherwise one piece, or 100 g. */
  initialGrams?: number
  onBack?: () => void
  onSaved: (id: string | null) => void
  onDelete?: () => void
}) {
  const [meal, setMeal] = useState(initialMeal)
  const [start] = useState(() => startingAmount(food, initialGrams))
  const [amount, setAmount] = useState(start.amount)
  /** The size of the pieces being counted; null when the amount is in grams. */
  const [size, setSize] = useState(start.size)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const amountId = useId()
  const { pieces } = food

  const parsed = parseAmount(amount)
  const entered = parsed === null || Number.isNaN(parsed) ? null : parsed
  const grams = entered === null ? null : size ? gramsOf(entered, size) : Math.round(entered * 10) / 10
  const nutrition = nutritionFor(food.per100g, grams ?? 0)

  /** Switches between grams and pieces, keeping about the same amount. */
  function countIn(next: PieceSize | null) {
    if ((next === null) === (size === null)) return
    if (next) setAmount(String(grams ? nearestCount(grams, next) : 1))
    else if (grams !== null) setAmount(String(grams))
    setSize(next)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (grams === null || grams <= 0) {
      return setError(size ? 'Enter how many you had, like 2 or 1.5.' : 'Enter how many grams you had, like 150 or 72.5.')
    }
    if (grams > MAX_FOOD_GRAMS) return setError(`That's over ${MAX_FOOD_GRAMS.toLocaleString('en-GB')} g. Log it in smaller parts.`)

    const name = food.brand ? `${food.name} (${food.brand})` : food.name
    const item: FoodItem = { name: name.slice(0, MAX_FOOD_NAME_LENGTH).trim(), ...nutrition, grams }
    setError(null)
    startTransition(async () => {
      const result = await attempt<string | undefined>(entry ? updateFoodEntry(entry.id, meal, item) : addFoodEntry(date, meal, item))
      if (!result.ok) return setError(result.error)
      onSaved(result.data ?? null)
    })
  }

  return (
    <form onSubmit={submit} className="min-h-0 space-y-4 overflow-y-auto pt-4">
      <div className="flex items-center gap-3">
        {onBack && (
          <button type="button" onClick={onBack} aria-label="Back to search" className={buttonStyles.icon}>
            <ChevronLeft size={18} />
          </button>
        )}
        <div className="min-w-0">
          <p className="truncate font-semibold text-white">{food.name}</p>
          <p className="truncate text-xs text-muted">
            {food.brand && `${food.brand}, `}
            {formatKcal(food.per100g.calories)} per 100 g
          </p>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex min-h-7 items-center justify-between gap-3">
          <label htmlFor={amountId} className="text-xs font-semibold text-muted">
            Amount
          </label>
          {pieces && (
            <div className="flex gap-1.5" role="group" aria-label="Count in">
              <button type="button" onClick={() => countIn(null)} aria-pressed={!size} className={pillStyles(!size)}>
                Grams
              </button>
              <button
                type="button"
                onClick={() => countIn(usualSize(pieces))}
                aria-pressed={!!size}
                className={`${pillStyles(!!size)} capitalize`}
              >
                {pieces.unit}s
              </button>
            </div>
          )}
        </div>
        <div className="relative">
          <input
            id={amountId}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            autoFocus={!entry}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onFocus={(e) => e.target.select()}
            className={`${inputStyles} pr-16 text-base font-semibold tabular-nums`}
          />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">
            {pieces && size ? `${pieces.unit}${entered === 1 ? '' : 's'}` : 'grams'}
          </span>
        </div>
        {pieces && size && (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
            {pieces.sizes.length > 1 && (
              <div className="flex gap-1.5" role="group" aria-label="Size">
                {pieces.sizes.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => setSize(option)}
                    aria-pressed={option === size}
                    className={`${pillStyles(option === size)} min-w-10 justify-center`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
            <p className="text-xs text-muted">About {formatGrams(size.grams)} each</p>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-sunken p-4" aria-live="polite">
        <p className="flex items-baseline gap-1.5">
          <span className="font-display text-3xl font-bold leading-none tabular-nums">
            {nutrition.calories.toLocaleString('en-GB')}
          </span>
          <span className="text-sm text-muted">kcal{grams !== null && grams > 0 && ` in ${formatGrams(grams)}`}</span>
        </p>
        <dl className="mt-4 grid grid-cols-3 gap-3">
          {MACROS.map(({ key, label, bar }) => (
            <div key={key} className="min-w-0">
              <dt className="flex items-center gap-1.5 text-[11px] text-muted">
                <span className={`h-2 w-2 shrink-0 rounded-full ${bar}`} aria-hidden />
                {label}
              </dt>
              <dd className="mt-0.5 text-sm font-bold tabular-nums">{formatGrams(nutrition[key])}</dd>
            </div>
          ))}
        </dl>
      </div>

      <MealPicker meal={meal} onChange={setMeal} />

      {error && <Alert>{error}</Alert>}

      <div className="flex gap-2 pt-1">
        {onDelete && (
          <button type="button" onClick={onDelete} aria-label="Delete food" className={`${buttonStyles.danger} shrink-0 px-5`}>
            <Trash2 size={18} />
          </button>
        )}
        <SubmitButton pending={pending} pendingLabel="Saving…">
          {entry ? 'Save changes' : `Add to ${MEAL_LABELS[meal]}`}
        </SubmitButton>
      </div>
    </form>
  )
}
