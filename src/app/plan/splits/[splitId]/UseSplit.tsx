'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { CalendarDays, Check, ClipboardList, Loader2 } from 'lucide-react'
import { Alert } from '@/components/ui/Card'
import { buttonStyles } from '@/components/ui/styles'
import { attempt } from '@/lib/attempt'
import { plural } from '@/lib/format'
import type { WeeklyPlan } from '@/lib/types'
import { isEmptyWeek } from '@/lib/week-splits'
import { saveWeek } from '@/app/schedule/actions'

/** Puts a ready-made split into the repeating week, with a way back until the page is left. */
export function UseSplit({
  week,
  weeklyPlan,
  isCurrent,
  ownDates,
}: {
  /** The split's own week. */
  week: WeeklyPlan
  /** The user's repeating week. */
  weeklyPlan: WeeklyPlan
  /** Whether the repeating week follows this split. */
  isCurrent: boolean
  /** How many of the coming dates have a plan of their own that differs from the week. */
  ownDates: number
}) {
  // The week from before the split was picked here.
  const [previous, setPrevious] = useState<WeeklyPlan | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startSaving] = useTransition()

  function save(next: WeeklyPlan, before: WeeklyPlan | null) {
    setError(null)
    startSaving(async () => {
      const result = await attempt(saveWeek(next))
      if (result.ok) setPrevious(before)
      else setError(result.error)
    })
  }

  const ownDatesNote =
    ownDates > 0 && `${plural(ownDates, 'date')} you planned yourself in Schedule ${ownDates === 1 ? 'keeps its' : 'keep their'} own workout.`

  return (
    <div className="space-y-3">
      {error && <Alert>{error}</Alert>}

      {isCurrent ? (
        <>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-success/50 bg-sunken p-3" role="status">
            <span className="flex items-center gap-2 text-sm font-bold text-success">
              <Check size={18} strokeWidth={3} /> {previous ? 'Your week is set' : 'This is your split'}
            </span>
            {previous && (
              <button type="button" onClick={() => save(previous, null)} disabled={isSaving} className={buttonStyles.chip}>
                {isSaving && <Loader2 size={13} className="animate-spin" />} Undo
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link href="/schedule?show=week" className={`${buttonStyles.secondary} text-xs`}>
              <CalendarDays size={14} /> Move days
            </Link>
            <Link href="/plan" className={`${buttonStyles.secondary} text-xs`}>
              <ClipboardList size={14} /> Edit exercises
            </Link>
          </div>
          {ownDatesNote && <p className="text-xs text-muted">{ownDatesNote}</p>}
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => save(week, weeklyPlan)}
            disabled={isSaving}
            className={`${buttonStyles.primary} w-full`}
          >
            {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />} Use this split
          </button>
          <p className="text-xs text-muted">
            {isEmptyWeek(weeklyPlan)
              ? 'Fills in your repeating week. You can still move days around and change the exercises.'
              : 'Replaces your repeating week from today on. Your exercises and past workouts stay as they are.'}{' '}
            {ownDatesNote}
          </p>
        </>
      )}
    </div>
  )
}
