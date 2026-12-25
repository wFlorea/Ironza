'use client'

import { useState, useTransition } from 'react'
import { Weight, X } from 'lucide-react'
import { WeightForm } from '@/components/WeightForm'
import { Card } from '@/components/ui/Card'
import { buttonStyles } from '@/components/ui/styles'
import { attempt } from '@/lib/attempt'
import type { WeightUnit } from '@/lib/types'
import { dismissWeeklyCheckIn } from './actions'

/**
 * Asks for this week's weight until it's logged or closed (closing skips the week); the history is on the Profile
 * page.
 */
export function WeeklyCheckIn({
  lastWeight,
  unit,
  healthConsent,
}: {
  lastWeight: number | null
  unit: WeightUnit
  healthConsent: boolean
}) {
  const [skipped, setSkipped] = useState(false)
  const [, startTransition] = useTransition()

  function skip() {
    setSkipped(true)
    // Without a connection it's only closed for now, and asks again next time.
    startTransition(async () => {
      await attempt(dismissWeeklyCheckIn())
    })
  }

  if (skipped) return null

  return (
    <Card className="mb-8">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Weight size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Weekly check-in</h2>
          <p className="text-xs text-muted">
            {lastWeight === null
              ? 'Log your weight once a week to see how it changes.'
              : 'Same weight as last time? One tap and you’re done.'}
          </p>
        </div>
        <button
          type="button"
          onClick={skip}
          aria-label="Skip this week"
          title="Skip this week"
          className={`${buttonStyles.icon} -mr-1 -mt-1`}
        >
          <X size={16} />
        </button>
      </div>
      <WeightForm lastWeight={lastWeight} unit={unit} healthConsent={healthConsent} />
    </Card>
  )
}
