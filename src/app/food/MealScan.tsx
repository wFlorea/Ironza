'use client'

import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { unstable_isUnrecognizedActionError as isUnrecognizedActionError, useRouter } from 'next/navigation'
import { ArrowLeftRight, Camera, ChevronLeft, Images, Loader2, Plus, X } from 'lucide-react'
import { Field } from '@/components/ui/AmountField'
import { Alert } from '@/components/ui/Card'
import { SubmitButton } from '@/components/ui/SubmitButton'
import { buttonStyles, inputStyles } from '@/components/ui/styles'
import { savePhotoConsent } from '@/app/settings/actions'
import { usualSize } from '@/lib/food-pieces'
import { searchCommonFoods } from '@/lib/foods-data'
import { formatKcal } from '@/lib/format'
import { MAX_SCANNED_FOODS, MAX_SCAN_NOTE_LENGTH, MAX_STRONG_SCANS_PER_MONTH, checkWeight } from '@/lib/meal-scan'
import { MAX_FOOD_GRAMS, MEAL_LABELS, nutritionFor, parseAmount, sumNutrition } from '@/lib/nutrition'
import type { ActionResult, CatalogFood, FoodGuess, FoodItem, IsoDate, Meal, ScannedFood } from '@/lib/types'
import { MealPicker } from './FoodForm'
import { MacroLine } from './MacroLine'
import { readMealPhoto } from './photos'

const UNREACHABLE = "Couldn't reach the server. Check your connection and try again."

/** A found food while it's being checked: the grams as typed. */
interface Row extends Omit<ScannedFood, 'grams'> {
  key: number
  grams: string
}

/** The typed grams, or null when they can't be logged. */
function gramsOfRow(row: Row): number | null {
  const grams = parseAmount(row.grams)
  return grams !== null && grams > 0 && grams <= MAX_FOOD_GRAMS ? Math.round(grams * 10) / 10 : null
}

/** Asks the server which foods are in the photo (a JPEG data URL). */
async function requestScan(photo: string, note: string, weight: number | null, signal: AbortSignal): Promise<ActionResult<ScannedFood[]>> {
  const response = await fetch('/api/food/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ photo: photo.slice(photo.indexOf(',') + 1), note, weight }),
    signal,
  })
  return response.json()
}

/** Logs the checked foods. Not with a server action: see the route. */
async function saveFoods(date: IsoDate, meal: Meal, foods: FoodItem[]): Promise<ActionResult> {
  const response = await fetch('/api/food/entries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ date, meal, foods }),
  })
  return response.json()
}

/** Logs a meal from a photo: the AI names the foods and guesses the grams, and the user corrects them before saving. */
export function MealScan({
  date,
  meal,
  hasConsent,
  onBack,
  onSaved,
}: {
  date: IsoDate
  meal: Meal
  hasConsent: boolean
  onBack: () => void
  onSaved: () => void
}) {
  const [agreed, setAgreed] = useState(hasConsent)
  const [photo, setPhoto] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [weight, setWeight] = useState('')
  const [scanning, setScanning] = useState(false)
  const [found, setFound] = useState<{ foods: ScannedFood[]; weight: number | null } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const request = useRef<AbortController | null>(null)

  // Leaving the screen drops a scan that's still running.
  useEffect(() => () => request.current?.abort(), [])

  async function pick(file: File) {
    setError(null)
    try {
      setPhoto(await readMealPhoto(file))
    } catch (readError) {
      console.error('readMealPhoto:', readError)
      setError("That photo couldn't be read. Try another one.")
    }
  }

  async function scan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!photo) return
    const grams = weight.trim() ? checkWeight(parseAmount(weight) ?? NaN) : null
    if (grams === undefined) return setError('Enter the weight in grams, like 450, or leave it empty.')
    const controller = new AbortController()
    request.current = controller
    setError(null)
    setScanning(true)
    try {
      const result = await requestScan(photo, note.trim(), grams, controller.signal)
      if (result.ok) setFound({ foods: result.data, weight: grams })
      else setError(result.error)
    } catch {
      if (controller.signal.aborted) return
      setError(UNREACHABLE)
    }
    setScanning(false)
  }

  if (!agreed) return <PhotoConsent onBack={onBack} onAgreed={() => setAgreed(true)} />
  if (found) return <ScanResults date={date} meal={meal} {...found} onBack={() => setFound(null)} onSaved={onSaved} />

  return (
    <form onSubmit={scan} className="min-h-0 space-y-4 overflow-y-auto pt-4">
      <Header title="Scan a meal" backLabel="Back to search" onBack={onBack} />

      {photo ? (
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-sunken">
          {/* Only on this device so far, so there's nothing for the image optimizer to fetch. */}
          <Image src={photo} alt="Your meal" fill unoptimized className={`object-cover ${scanning ? 'opacity-40' : ''}`} />
          {scanning && (
            <p className="absolute inset-0 flex items-center justify-center gap-2 text-sm font-semibold text-white" role="status">
              <Loader2 size={18} className="animate-spin" /> Looking at your meal…
            </p>
          )}
        </div>
      ) : (
        <p className="text-sm leading-relaxed text-muted">
          Take a photo from slightly above, with the whole plate and some cutlery in it. The AI names the foods and guesses
          the grams, and you check them before anything is saved.
        </p>
      )}

      {!scanning && (
        <div className="grid grid-cols-2 gap-2">
          <PhotoButton icon={<Camera size={18} />} label={photo ? 'Retake' : 'Take a photo'} camera onPick={pick} />
          <PhotoButton icon={<Images size={18} />} label="From gallery" onPick={pick} />
        </div>
      )}

      {photo && (
        <>
          <Field label="Total weight of the food (optional)">
            <span className="relative block">
              <input
                type="text"
                inputMode="decimal"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                disabled={scanning}
                placeholder="e.g. 450"
                autoComplete="off"
                className={`${inputStyles} pr-8`}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">g</span>
            </span>
          </Field>
          <p className="text-[11px] leading-relaxed text-muted">
            Without the plate and drinks. The amounts are then made to add up to it, and a stronger AI looks at the photo, up to{' '}
            {MAX_STRONG_SCANS_PER_MONTH} times a month.
          </p>
          <Field label="Anything you know (optional)">
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={scanning}
              maxLength={MAX_SCAN_NOTE_LENGTH}
              placeholder="e.g. 200 g chicken, fried in oil"
              autoComplete="off"
              className={inputStyles}
            />
          </Field>
          <p className="text-[11px] leading-relaxed text-muted">Naming the dish, or the oil and sauce used, helps too.</p>
        </>
      )}

      {error && <Alert>{error}</Alert>}

      {photo && (
        <SubmitButton pending={scanning} pendingLabel="Scanning…">
          Find the foods
        </SubmitButton>
      )}
    </form>
  )
}

function Header({ title, backLabel, onBack }: { title: string; backLabel: string; onBack: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={onBack} aria-label={backLabel} className={buttonStyles.icon}>
        <ChevronLeft size={18} />
      </button>
      <h3 className="font-semibold">{title}</h3>
    </div>
  )
}

function PhotoButton({ icon, label, camera = false, onPick }: { icon: ReactNode; label: string; camera?: boolean; onPick: (file: File) => void }) {
  return (
    <label className={`${buttonStyles.secondary} cursor-pointer text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/60`}>
      {icon} {label}
      <input
        type="file"
        accept="image/*"
        capture={camera ? 'environment' : undefined}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          // Cleared, so picking the same photo again counts as a change.
          e.target.value = ''
          if (file) onPick(file)
        }}
      />
    </label>
  )
}

/** Asked once, before the first photo. */
function PhotoConsent({ onBack, onAgreed }: { onBack: () => void; onAgreed: () => void }) {
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function agree() {
    setError(null)
    startTransition(async () => {
      const result = await savePhotoConsent(true).catch((agreeError) => {
        // The app was updated while this page was open. There's nothing to lose here yet, so load the new version.
        if (isUnrecognizedActionError(agreeError)) window.location.reload()
        return null
      })
      if (result?.ok) onAgreed()
      else setError(result?.error ?? UNREACHABLE)
    })
  }

  return (
    <div className="min-h-0 space-y-4 overflow-y-auto pt-4">
      <Header title="Before your first scan" backLabel="Back to search" onBack={onBack} />
      <div className="space-y-3 text-sm leading-relaxed text-muted">
        <p>
          To find the foods, Ironza sends your photo and note to <strong className="text-white">Anthropic</strong>, an AI company in the
          United States, without your name or email. Ironza doesn&apos;t keep the photo. Anthropic normally deletes it within 30 days.
        </p>
        <p>Keep people and anything private out of the photo. You can take this back any time in Settings.</p>
        <p>
          <Link href="/privacy" target="_blank" className="font-semibold text-primary hover:underline">
            Privacy Policy
          </Link>
        </p>
      </div>
      {error && <Alert>{error}</Alert>}
      <button type="button" onClick={agree} disabled={pending} aria-busy={pending} className={`${buttonStyles.primary} w-full`}>
        {pending && <Loader2 size={18} className="animate-spin" />} I agree, continue
      </button>
    </div>
  )
}

/** The found foods, to correct before they're logged. */
function ScanResults({
  date,
  meal: initialMeal,
  foods,
  weight,
  onBack,
  onSaved,
}: {
  date: IsoDate
  meal: Meal
  foods: ScannedFood[]
  /** What the food weighed together, when the user typed it. */
  weight: number | null
  onBack: () => void
  onSaved: () => void
}) {
  const [rows, setRows] = useState<Row[]>(() => foods.map((food, key) => ({ ...food, key, grams: String(food.grams) })))
  /** The row a food is being picked for: an existing one to replace, or a new one. */
  const [picking, setPicking] = useState<Row | 'new' | null>(null)
  const [meal, setMeal] = useState(initialMeal)
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const total = sumNutrition(rows.map((row) => nutritionFor(row.per100g, gramsOfRow(row) ?? 0)))

  function change(key: number, changes: Partial<Row>) {
    setRows((all) => all.map((row) => (row.key === key ? { ...row, ...changes } : row)))
  }

  /** Switches to another guess, keeping the old one to go back to. */
  function swap({ key, name, per100g, estimated, alternatives }: Row, guess: FoodGuess) {
    change(key, { ...guess, alternatives: alternatives.map((other) => (other === guess ? { name, per100g, estimated } : other)) })
  }

  function pickFood({ name, per100g, pieces }: CatalogFood) {
    const food = { name, per100g, estimated: false, alternatives: [] }
    if (picking === 'new') {
      const grams = String(pieces ? usualSize(pieces).grams : 100)
      setRows((all) => [...all, { ...food, grams, key: Math.max(-1, ...all.map((row) => row.key)) + 1 }])
    } else if (picking) {
      change(picking.key, food)
    }
    setPicking(null)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const items = rows.map((row) => ({ row, grams: gramsOfRow(row) }))
    const wrong = items.find((item) => item.grams === null)
    if (wrong) return setError(`Enter how many grams of ${wrong.row.name} you had, like 150.`)

    setError(null)
    startTransition(async () => {
      const result = await saveFoods(
        date,
        meal,
        items.map(({ row, grams }) => ({ name: row.name, ...nutritionFor(row.per100g, grams ?? 0), grams }))
      ).catch(() => null)
      if (!result?.ok) return setError(result?.error ?? UNREACHABLE)
      onSaved()
      router.refresh()
    })
  }

  if (picking) {
    return <FoodPicker title={picking === 'new' ? 'Add a food' : `Replace ${picking.name}`} onBack={() => setPicking(null)} onPick={pickFood} />
  }

  return (
    <form onSubmit={submit} className="min-h-0 space-y-4 overflow-y-auto pt-4">
      <Header title="Check the amounts" backLabel="Back to the photo" onBack={onBack} />
      <p className="text-xs leading-relaxed text-muted">
        {weight === null
          ? "These are guesses, and can be far off. Correct the grams, and add any oil or sauce the photo can't show."
          : `The amounts were made to add up to the ${weight} g you weighed. How they're split is a guess, so correct what looks wrong.`}
      </p>

      {rows.length > 0 && (
        <ul className="divide-y divide-white/5 rounded-2xl border border-border bg-sunken">
          {rows.map((row) => (
            <li key={row.key} className="space-y-2 p-3">
              <div className="flex items-start gap-1">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white">{row.name}</p>
                  <MacroLine food={nutritionFor(row.per100g, gramsOfRow(row) ?? 0)} />
                  {row.estimated && <p className="text-[11px] text-muted">Not in the food list, so its nutrition is a guess too</p>}
                </div>
                <button type="button" onClick={() => setPicking(row)} aria-label={`Replace ${row.name}`} title="Pick another food" className={buttonStyles.icon}>
                  <ArrowLeftRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setRows((all) => all.filter((other) => other !== row))}
                  aria-label={`Remove ${row.name}`}
                  title="Remove"
                  className={buttonStyles.icon}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="flex items-center justify-between gap-3">
                <label className="relative block w-28">
                  <span className="sr-only">Grams of {row.name}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={row.grams}
                    onChange={(e) => change(row.key, { grams: e.target.value })}
                    onFocus={(e) => e.target.select()}
                    className={`${inputStyles} py-2 pr-7 font-semibold tabular-nums`}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">g</span>
                </label>
                <span className="text-sm font-bold tabular-nums">{formatKcal(nutritionFor(row.per100g, gramsOfRow(row) ?? 0).calories)}</span>
              </div>
              {row.alternatives.length > 0 && (
                <div role="group" aria-label={`What ${row.name} could also be`} className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-muted">Could also be</span>
                  {row.alternatives.map((other) => (
                    <button key={other.name} type="button" onClick={() => swap(row, other)} className={buttonStyles.chip}>
                      {other.name}
                      <span className="font-normal text-muted">{formatKcal(nutritionFor(other.per100g, gramsOfRow(row) ?? 0).calories)}</span>
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {rows.length < MAX_SCANNED_FOODS && (
        <button type="button" onClick={() => setPicking('new')} className={`${buttonStyles.secondary} w-full text-sm`}>
          <Plus size={16} /> Add a food
        </button>
      )}

      <div className="flex items-center justify-between gap-3 px-1" aria-live="polite">
        <div>
          <p className="text-xs text-muted">Total</p>
          <MacroLine food={total} />
        </div>
        <span className="font-display text-2xl font-bold tabular-nums">{formatKcal(total.calories)}</span>
      </div>

      <MealPicker meal={meal} onChange={setMeal} />
      {error && <Alert>{error}</Alert>}
      {rows.length > 0 && (
        <SubmitButton pending={pending} pendingLabel="Saving…">
          Add to {MEAL_LABELS[meal]}
        </SubmitButton>
      )}
    </form>
  )
}

/** Finds one of the built-in foods, to add or to swap in for a wrong guess. */
function FoodPicker({ title, onBack, onPick }: { title: string; onBack: () => void; onPick: (food: CatalogFood) => void }) {
  const [query, setQuery] = useState('')
  const text = query.trim()
  const results = searchCommonFoods(text)

  return (
    <div className="flex h-[min(70vh,36rem)] min-h-0 flex-col gap-3 pt-4">
      <Header title={title} backLabel="Back to the foods" onBack={onBack} />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search foods"
        placeholder="Search, e.g. olive oil"
        autoComplete="off"
        autoFocus
        className={inputStyles}
      />
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {results.map((food) => (
          <li key={food.id}>
            <button
              type="button"
              onClick={() => onPick(food)}
              className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-white/[0.04]"
            >
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{food.name}</span>
              <span className="shrink-0 text-xs text-muted">{formatKcal(Math.round(food.per100g.calories))} per 100 g</span>
            </button>
          </li>
        ))}
        {text && results.length === 0 && <li className="py-6 text-center text-sm text-muted">Nothing found for “{text}”.</li>}
      </ul>
    </div>
  )
}
