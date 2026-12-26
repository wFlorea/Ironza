'use client'

import { useOptimistic, useState, useTransition } from 'react'
import Link from 'next/link'
import { Check, ChevronLeft, ChevronRight, LayoutGrid, Loader2, RotateCcw } from 'lucide-react'
import { DayRow, WeekList } from '@/components/DayRow'
import { Alert } from '@/components/ui/Card'
import { SplitPicture } from '@/components/ui/MusclePicture'
import { buttonStyles } from '@/components/ui/styles'
import { attempt } from '@/lib/attempt'
import { addDays, formatDate } from '@/lib/date'
import { plural } from '@/lib/format'
import { PLANNING_WEEKS, planningWindow, splitForDate } from '@/lib/schedule'
import { REST_DAY, SPLIT_OPTIONS } from '@/lib/splits'
import { isEmptyWeek } from '@/lib/week-splits'
import type { ActionResult, DatePlans, IsoDate, SplitType, WeeklyPlan } from '@/lib/types'
import { saveScheduleDays, saveWeek, saveWeeklyDefault } from './actions'

const WEEK_LABELS = ['This week', 'Next week', 'In 2 weeks', 'In 3 weeks']

type Mode = 'dates' | 'week'

export function ScheduleClient({
  today,
  todaysProgress,
  weeklyPlan,
  datePlans,
  exerciseCounts,
  followedSplit,
  startWith,
}: {
  today: IsoDate
  /** Once today's workout has sets. It can't move to another day then. */
  todaysProgress?: 'In progress' | 'Finished'
  weeklyPlan: WeeklyPlan
  datePlans: DatePlans
  exerciseCounts: Record<SplitType, number>
  /**
   * Name of the ready-made split the repeating week follows. Its workouts can only be moved, so that none of them ends up
   * in the week twice while another one is gone, until someone asks to pick them.
   */
  followedSplit?: string
  startWith: Mode
}) {
  const [mode, setMode] = useState(startWith)
  const [weekOffset, setWeekOffset] = useState(0)
  const [wantsToPick, setWantsToPick] = useState(false)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startSaving] = useTransition()

  const [plans, setOptimisticPlans] = useOptimistic(datePlans, (state, changes: DatePlans) => ({ ...state, ...changes }))
  const [week, setOptimisticWeek] = useOptimistic(weeklyPlan)

  const canPick = !followedSplit || wantsToPick

  function save(applyOptimistic: () => void, action: () => Promise<ActionResult>) {
    setOpenKey(null)
    setError(null)
    startSaving(async () => {
      applyOptimistic()
      const result = await attempt(action())
      if (!result.ok) setError(result.error)
    })
  }

  function saveDates(changes: DatePlans) {
    save(() => setOptimisticPlans(changes), () => saveScheduleDays(changes))
  }

  function moveInWeek(moved: WeeklyPlan) {
    save(() => setOptimisticWeek(moved), () => saveWeek(moved))
  }

  function pickForWeekday(day: number, split: SplitType) {
    save(() => setOptimisticWeek(week.map((s, i) => (i === day ? split : s))), () => saveWeeklyDefault(day, split))
  }

  const describe = (split: SplitType) => (split === REST_DAY ? undefined : plural(exerciseCounts[split], 'exercise'))

  /** The props that let a day open its menu of workouts. */
  function picking(key: string, split: SplitType, onPick: (split: SplitType) => void) {
    return {
      isOpen: openKey === key,
      onToggle: canPick ? () => setOpenKey(openKey === key ? null : key) : undefined,
      children: (
        <SplitPicker selected={split} onSelect={(next) => (next === split ? setOpenKey(null) : onPick(next))} />
      ),
    }
  }

  const { weekStart } = planningWindow(today)
  const weekDates = Array.from({ length: 7 }, (_, day) => addDays(weekStart, weekOffset * 7 + day))
  const splits = weekDates.map((date) => splitForDate(date, plans, week))
  const workoutCount = splits.filter((split) => split !== REST_DAY).length
  // The days behind us stay as they are, and so does today once its workout has started.
  const fixedDays = weekDates.filter((date) => date < today || (date === today && todaysProgress)).length
  const isChanged = splits.some((split, day) => day >= fixedDays && split !== week[day])

  /** Plans the days of the shown week that can still change. */
  function saveShownWeek(next: WeeklyPlan) {
    saveDates(Object.fromEntries(weekDates.map((date, day) => [date, next[day]] as const).slice(fixedDays)))
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-border bg-surface p-1" role="tablist">
        {(
          [
            ['dates', 'Dates'],
            ['week', 'Repeating week'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => {
              setMode(value)
              setOpenKey(null)
            }}
            className={`rounded-xl py-2 text-xs font-bold transition-colors ${
              mode === value ? 'bg-primary-solid text-on-primary' : 'text-foreground/60 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {!followedSplit && (mode === 'week' || isEmptyWeek(week)) && (
        <Link href="/plan/splits" className={`${buttonStyles.secondary} text-xs`}>
          <LayoutGrid size={14} /> Fill in the week with a ready-made split
        </Link>
      )}

      {mode === 'dates' && (
        <>
          <div className="flex items-center justify-between rounded-2xl border border-border bg-surface p-3">
            <WeekButton direction="previous" hidden={weekOffset === 0} onClick={() => setWeekOffset((w) => w - 1)} />
            <div className="text-center">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-muted">{WEEK_LABELS[weekOffset]}</span>
              <span className="text-sm font-extrabold text-white">
                {formatDate(weekDates[0], { day: 'numeric', month: 'short' })} –{' '}
                {formatDate(weekDates[6], { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            </div>
            <WeekButton
              direction="next"
              hidden={weekOffset === PLANNING_WEEKS - 1}
              onClick={() => setWeekOffset((w) => w + 1)}
            />
          </div>

          <div className="flex items-center justify-between px-1 text-xs font-bold">
            <span className="uppercase tracking-wider text-muted">
              Week {weekOffset + 1} of {PLANNING_WEEKS}
            </span>
            <span className="text-primary">{plural(workoutCount, 'workout')}</span>
          </div>
        </>
      )}

      <p className="flex items-start justify-between gap-3 px-1 text-xs text-muted">
        {mode === 'dates'
          ? 'This only changes the week you see. To change every week, use Repeating week.'
          : 'This changes every week from today on, except the ones you changed under Dates.'}
        {isSaving && <Loader2 size={16} className="shrink-0 animate-spin text-primary" aria-label="Saving" />}
      </p>

      {error && <Alert>{error}</Alert>}

      {mode === 'dates' ? (
        <WeekList key={weekOffset} week={splits} fixedDays={fixedDays} onMove={saveShownWeek}>
          {(split, day, id) => {
            const date = weekDates[day]
            const isPast = date < today
            const progress = date === today ? todaysProgress : undefined
            return (
              <DayRow
                id={id}
                day={day}
                date={date}
                split={split}
                detail={progress ?? describe(split)}
                isToday={date === today}
                isPast={isPast}
                // Days behind us keep the plan they had, also from before the repeating week changed.
                isCustom={!isPast && split !== week[day]}
                href={isPast ? `/workouts/${date}` : progress && !canPick ? '/tracker' : undefined}
                {...picking(date, split, (next) => saveDates({ [date]: next }))}
              />
            )
          }}
        </WeekList>
      ) : (
        <WeekList week={week} onMove={moveInWeek}>
          {(split, day, id) => (
            <DayRow
              id={id}
              day={day}
              split={split}
              detail={describe(split)}
              {...picking(`weekday-${day}`, split, (next) => pickForWeekday(day, next))}
            />
          )}
        </WeekList>
      )}

      {mode === 'dates' && isChanged && (
        <button
          type="button"
          onClick={() => saveShownWeek(week)}
          className={`${buttonStyles.secondary} w-full text-xs`}
        >
          <RotateCcw size={14} /> Reset to your repeating week
        </button>
      )}

      {mode === 'week' && followedSplit && (
        <Link href="/plan/splits" className={`${buttonStyles.secondary} text-xs`}>
          <LayoutGrid size={14} /> Pick another split
        </Link>
      )}

      {followedSplit &&
        (wantsToPick ? (
          <p className="text-center text-xs text-muted">Tap a day to pick its workout.</p>
        ) : (
          <button
            type="button"
            onClick={() => setWantsToPick(true)}
            className="mx-auto block py-1 text-xs font-semibold text-muted underline underline-offset-2 hover:text-white"
          >
            Pick the workouts yourself
          </button>
        ))}
    </div>
  )
}

function WeekButton({ direction, hidden, onClick }: { direction: 'previous' | 'next'; hidden: boolean; onClick: () => void }) {
  if (hidden) return <span className="w-[34px]" />
  const Icon = direction === 'previous' ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${direction === 'previous' ? 'Previous' : 'Next'} week`}
      className="rounded-xl bg-surface p-2 text-foreground/80 transition-colors hover:text-white"
    >
      <Icon size={18} />
    </button>
  )
}

function SplitPicker({ selected, onSelect }: { selected: SplitType; onSelect: (split: SplitType) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {SPLIT_OPTIONS.map((option) => {
        const isSelected = option.id === selected
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onSelect(option.id)}
            aria-pressed={isSelected}
            className={`flex items-center gap-2 rounded-xl border p-1.5 pr-2 text-xs font-bold transition-colors max-[359px]:gap-1 max-[359px]:pr-1 ${
              isSelected
                ? 'border-primary bg-primary/15 text-white'
                : 'border-border bg-sunken/60 text-foreground/80 hover:border-foreground/35'
            }`}
          >
            <SplitPicture split={option.id} className="h-10 w-10 rounded-lg max-[359px]:h-7 max-[359px]:w-7" />
            <span className="flex-1 text-left">{option.name}</span>
            {isSelected && <Check size={14} className="text-primary" />}
          </button>
        )
      })}
    </div>
  )
}
