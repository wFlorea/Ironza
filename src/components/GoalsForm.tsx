'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { saveGoals } from '@/app/dashboard/actions'
import { PaceDial } from '@/components/PaceDial'
import { PlanSlider } from '@/components/PlanSlider'
import { AmountField, Field } from '@/components/ui/AmountField'
import { Alert } from '@/components/ui/Card'
import { SubmitButton } from '@/components/ui/SubmitButton'
import { buttonStyles, inputStyles } from '@/components/ui/styles'
import { attempt } from '@/lib/attempt'
import { goalWeightText, maintenanceCaloriesFor, missingForCalories, underweightWarning } from '@/lib/body'
import { addDays, formatDate } from '@/lib/date'
import { formatKcal, formatWeight } from '@/lib/format'
import {
  FAT_SHARE,
  MACROS,
  MAX_GOAL_DAYS,
  MIN_CALORIE_GOAL,
  PROTEIN_PER_KG,
  WEIGHT_PLANS,
  caloriesFromMacros,
  daysToGoal,
  goalsForCalories,
  hasOwnGoals,
  isGoalDate,
  macrosForCalories,
  parseAmount,
  planCalories,
  planForDate,
  planForStats,
  recommendedGoals,
  safePlanCalories,
  weeklyWeightChange,
} from '@/lib/nutrition'
import type { BodyStats, IsoDate, Nutrition, NutritionGoals, PlanPace, WeightPlan, WeightUnit } from '@/lib/types'
import { fromKg, toKg, weightText } from '@/lib/units'

type Macro = Exclude<keyof Nutrition, 'calories'>
/** The fields as typed. */
type Fields = Record<keyof Nutrition | 'goalWeight', string>

const longDate = (date: IsoDate) => formatDate(date, { day: 'numeric', month: 'long', year: 'numeric' })
const textOf = (value: number | null) => (value === null ? '' : String(value))

/** A typed amount as a whole number; NaN when it isn't a number. */
function wholeAmount(text: string): number | null {
  const amount = parseAmount(text)
  return amount === null ? null : Math.round(amount)
}

/**
 * The goal weight, the weight plan, and the daily calorie and macro goals. Picking a plan or its pace fills in the
 * calories and macros from the user's maintenance (see `planCalories`). When the user's weight is known, typing the
 * calories fills in the macros (see `macrosForCalories`). A date for the goal weight picks the plan and pace (see
 * `planForDate`), and picking either by hand drops the date again. Changing a macro adds the calories back up from the macros.
 */
export function GoalsForm({
  body,
  goalWeight,
  goalDate,
  today,
  goals,
  weightPlan,
  planPace,
  unit,
  onSaved,
  onAddDetails,
}: {
  /** The user's body stats: the weight for the protein, all of them for the maintenance calories. */
  body: BodyStats
  goalWeight: number | null
  goalDate: IsoDate | null
  today: IsoDate
  goals: NutritionGoals
  weightPlan: WeightPlan
  planPace: PlanPace
  unit: WeightUnit
  onSaved: () => void
  /** Opens the details form, for the stats the maintenance still needs. */
  onAddDetails: () => void
}) {
  const [fields, setFields] = useState<Fields>({
    goalWeight: weightText(goalWeight, unit),
    calories: textOf(goals.calories),
    protein: textOf(goals.protein),
    carbs: textOf(goals.carbs),
    fat: textOf(goals.fat),
  })
  // A date that has passed no longer counts.
  const [date, setDate] = useState(isGoalDate(goalDate, today) ? goalDate : '')
  const [plan, setPlan] = useState(weightPlan)
  const [pace, setPace] = useState(planPace)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const { weight } = body
  const typedTarget = parseAmount(fields.goalWeight)
  // Typed in the user's unit, kept in kg.
  const target = typedTarget === null || Number.isNaN(typedTarget) ? typedTarget : toKg(typedTarget, unit)
  const maintenance = maintenanceCaloriesFor(body)
  const planned = maintenance === null ? null : safePlanCalories(maintenance, plan, pace, body.sex)
  const heldAtLimit = maintenance !== null && planned !== null && planned > planCalories(maintenance, plan, pace)
  const typedGoals: NutritionGoals = {
    calories: wholeAmount(fields.calories),
    protein: wholeAmount(fields.protein),
    carbs: wholeAmount(fields.carbs),
    fat: wholeAmount(fields.fat),
  }
  const planGoals = recommendedGoals(body, plan, pace)

  const hasTarget = target !== null && target > 0
  const warning = underweightWarning(body, hasTarget ? target : null, plan)
  const days = hasTarget && isGoalDate(date, today) ? daysToGoal(body, target, plan, pace) : null
  const arrival = days === null ? null : addDays(today, days)
  const dateNote = !date
    ? 'Pick a date and your plan and pace follow from it.'
    : !isGoalDate(date, today)
      ? 'Pick a date from tomorrow up to 2 years ahead.'
      : !hasTarget
        ? 'Add a goal weight to go with the date.'
        : arrival === null || days === 0
        ? 'Your pace follows from this date, and adjusts at every weigh-in.'
        : arrival > date
          ? `That's sooner than the quickest pace gets you there: around ${longDate(arrival)}. Your plan won't go faster than that.`
          : `At this pace you'd get there around ${longDate(arrival)}. It adjusts at every weigh-in, and picking a plan or pace yourself clears the date.`

  /** Switches to a plan and pace, and fills in the calories and macros they give when the maintenance is known. */
  function choosePlan(nextPlan: WeightPlan, nextPace: PlanPace) {
    setPlan(nextPlan)
    setPace(nextPace)
    if (maintenance === null || weight === null) return
    const next = goalsForCalories(safePlanCalories(maintenance, nextPlan, nextPace, body.sex), weight)
    setFields((f) => ({
      ...f,
      calories: String(next.calories),
      protein: String(next.protein),
      carbs: String(next.carbs),
      fat: String(next.fat),
    }))
  }

  // The details were just added: what was typed before them now gives a plan and calories.
  const [knownBody, setKnownBody] = useState(body)
  if (knownBody !== body) {
    setKnownBody(body)
    if (maintenanceCaloriesFor(knownBody) === null && maintenance !== null) {
      const goal = hasTarget ? target : null
      const next = planForDate(body, goal, date || null, today, planForStats(knownBody, body, goal, plan), pace)
      choosePlan(next.plan, next.pace)
    }
  }

  /** Follows the date to a plan and pace, once there's a goal weight to go with it. */
  function followDate(nextDate: string, goalText: string) {
    const typed = parseAmount(goalText)
    if (typed === null || !(typed > 0) || !isGoalDate(nextDate, today)) return
    // From 'maintain', so the goal weight decides between a cut and a bulk.
    const next = planForDate(body, toKg(typed, unit), nextDate, today, 'maintain', pace)
    if (next.plan !== plan || next.pace !== pace) choosePlan(next.plan, next.pace)
  }

  function chooseByHand(nextPlan: WeightPlan, nextPace: PlanPace) {
    setDate('')
    choosePlan(nextPlan, nextPace)
  }

  function changeCalories(value: string) {
    const calories = parseAmount(value)
    // Below a real goal (while it's still being typed, say) the macros stay as they are.
    if (weight === null || calories === null || Number.isNaN(calories) || calories < MIN_CALORIE_GOAL) {
      return setFields((f) => ({ ...f, calories: value }))
    }
    const { protein, carbs, fat } = macrosForCalories(calories, weight)
    setFields((f) => ({ ...f, calories: value, protein: String(protein), carbs: String(carbs), fat: String(fat) }))
  }

  function changeMacro(key: Macro, value: string) {
    setFields((f) => {
      const next = { ...f, [key]: value }
      const [protein, carbs, fat] = MACROS.map((macro) => parseAmount(next[macro.key]))
      // Calories follow once the macros are numbers; an empty one counts as 0.
      if ([protein, carbs, fat].some((amount) => Number.isNaN(amount))) return next
      if (protein === null && carbs === null && fat === null) return next
      return { ...next, calories: String(caloriesFromMacros({ protein: protein ?? 0, carbs: carbs ?? 0, fat: fat ?? 0 })) }
    })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if ([target, ...Object.values(typedGoals)].some((amount) => Number.isNaN(amount))) {
      return setError('Use numbers only, like 2200 or 72.5.')
    }

    setError(null)
    startTransition(async () => {
      const result = await attempt(saveGoals(target, date || null, plan, pace, typedGoals))
      if (!result.ok) return setError(result.error)
      onSaved()
    })
  }

  return (
    <form onSubmit={submit} className="min-h-0 space-y-4 overflow-y-auto pt-4">
      <p className="text-xs leading-relaxed text-muted">What you&apos;re aiming for. Leave a field empty to skip that goal.</p>

      <div>
        <AmountField
          label="Goal weight"
          unit={unit}
          value={fields.goalWeight}
          onChange={(goalWeight) => {
            setFields((f) => ({ ...f, goalWeight }))
            followDate(date, goalWeight)
          }}
          placeholder={weight === null ? (unit === 'kg' ? 'e.g. 70' : 'e.g. 155') : weightText(weight, unit)}
        />
        {weight !== null && (
          <p className="mt-1.5 text-[11px] text-muted">
            You weigh {formatWeight(weight, unit)} now
            {target !== null && !Number.isNaN(target) && target > 0 && `: ${goalWeightText(weight, target, unit)}`}.
          </p>
        )}
      </div>

      <div>
        <Field label="Reach it by (optional)">
          <input
            type="date"
            value={date}
            min={addDays(today, 1)}
            max={addDays(today, MAX_GOAL_DAYS)}
            onChange={(e) => {
              setDate(e.target.value)
              followDate(e.target.value, fields.goalWeight)
            }}
            aria-describedby="goal-date-note"
            className={`${inputStyles} min-w-0 appearance-none`}
          />
        </Field>
        <p id="goal-date-note" role="status" className="mt-1.5 text-[11px] leading-relaxed text-muted">
          {dateNote}
        </p>
      </div>

      <div className="space-y-3 border-t border-white/5 pt-4">
        {warning && <Alert>{warning}</Alert>}
        <PlanSlider value={plan} onChange={(next) => chooseByHand(next, pace)} />
        {maintenance === null && (
          <Alert tone="info">
            Add your {new Intl.ListFormat('en-GB').format(missingForCalories(body))} to work out your maintenance. Until then your plan can&apos;t set
            your calories.
            <button type="button" onClick={onAddDetails} className={`${buttonStyles.soft} mt-2.5 w-full py-2 text-xs`}>
              Add details
            </button>
          </Alert>
        )}
        {plan !== 'maintain' && (
          <PaceDial
            label={`${WEIGHT_PLANS.find((option) => option.key === plan)?.label} pace`}
            value={pace}
            onChange={(next) => chooseByHand(plan, next)}
          >
            {maintenance !== null && planned !== null && (
              <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
                <span className="font-semibold text-white">{formatKcal(planned)} a day</span>,{' '}
                {formatKcal(Math.abs(planned - maintenance))} {plan === 'cut' ? 'under' : 'over'} your maintenance: about{' '}
                {fromKg(Math.abs(weeklyWeightChange(planned, maintenance)), unit).toLocaleString('en-GB', {
                  maximumFractionDigits: 1,
                })}{' '}
                {unit} a week {plan === 'cut' ? 'off' : 'on'}.
                {heldAtLimit && ' A faster cut would be too low, so this is as far as a plan goes.'}
              </p>
            )}
          </PaceDial>
        )}
        {maintenance !== null && (
          <p className="text-[11px] leading-relaxed text-muted">
            Your maintenance is {formatKcal(maintenance)} a day. Your plan fills in the calories below. These are estimates
            from a formula, not medical advice.
          </p>
        )}
      </div>

      <div className="space-y-3 border-t border-white/5 pt-4">
        <h3 className="text-sm font-semibold text-white">Each day</h3>
        <AmountField label="Calories" unit="kcal" value={fields.calories} onChange={changeCalories} placeholder="e.g. 2200" />
        <div className="grid grid-cols-3 gap-2">
          {MACROS.map(({ key, label }) => (
            <AmountField key={key} label={label} unit="g" value={fields[key]} onChange={(value) => changeMacro(key, value)} />
          ))}
        </div>
        <p className="text-[11px] leading-relaxed text-muted">
          {weight === null
            ? 'Add your weight and the macros fill in from your calories.'
            : `Protein is ${PROTEIN_PER_KG} g per kg you weigh, fat is ${FAT_SHARE * 100}% of the calories and carbs are the rest. Change a macro and the calories follow.`}
        </p>
        {planGoals !== null &&
          (hasOwnGoals(typedGoals, body, plan, pace) ? (
            <>
              <p className="text-[11px] leading-relaxed text-muted">You set these yourself, so a weigh-in won&apos;t change them.</p>
              <button type="button" onClick={() => choosePlan(plan, pace)} className={`${buttonStyles.soft} w-full py-2 text-xs`}>
                Use my plan&apos;s {formatKcal(planGoals.calories)} instead
              </button>
            </>
          ) : (
            <p className="text-[11px] leading-relaxed text-muted">These numbers come from your plan and adjust at every weigh-in.</p>
          ))}
      </div>

      {error && <Alert>{error}</Alert>}

      <SubmitButton pending={pending} pendingLabel="Saving…">
        Save goals
      </SubmitButton>
    </form>
  )
}
