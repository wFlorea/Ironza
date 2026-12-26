'use client'

import { useState, useTransition } from 'react'
import { ArrowRight, Dumbbell, Loader2 } from 'lucide-react'
import { SplitGrid } from '@/components/SplitGrid'
import { Alert } from '@/components/ui/Card'
import { buttonStyles } from '@/components/ui/styles'
import type { WorkoutSplit } from '@/lib/types'
import { isOutdated, startWorkout } from './server'

function useStartWorkout() {
  const [error, setError] = useState<string | null>(null)
  const [starting, setStarting] = useState<WorkoutSplit | null>(null)
  const [isPending, startTransition] = useTransition()

  function start(split: WorkoutSplit) {
    setError(null)
    setStarting(split)
    startTransition(async () => {
      try {
        const result = await startWorkout(split)
        if (!result.ok) setError(result.error)
        // A page from before an update doesn't switch to the started workout by itself.
        else if (isOutdated()) window.location.reload()
      } catch {
        setError('Could not reach the server. Check your connection and try again.')
      }
    })
  }

  return { error, start, startingSplit: isPending ? starting : null }
}

/** Starts today's planned workout. */
export function StartWorkoutButton({ split }: { split: WorkoutSplit }) {
  const { error, start, startingSplit } = useStartWorkout()
  return (
    <div className="space-y-3">
      {error && <Alert>{error}</Alert>}
      <button type="button" onClick={() => start(split)} disabled={startingSplit !== null} className={`${buttonStyles.primary} w-full`}>
        {startingSplit ? <Loader2 size={18} className="animate-spin" /> : <Dumbbell size={18} />}
        Start workout
        <ArrowRight size={18} />
      </button>
    </div>
  )
}

/** Lets the user pick a workout on a rest day. */
export function StartWorkoutPicker() {
  const { error, start, startingSplit } = useStartWorkout()
  return (
    <div className="space-y-3">
      {error && <Alert>{error}</Alert>}
      <SplitGrid onPick={start} opening={startingSplit} />
    </div>
  )
}
