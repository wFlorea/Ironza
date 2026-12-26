'use client'

import { startTransition, useOptimistic, useState } from 'react'
import { DayRow, WeekList } from '@/components/DayRow'
import { Alert } from '@/components/ui/Card'
import { attempt } from '@/lib/attempt'
import { REST_DAY, getSplitOption } from '@/lib/splits'
import type { WeeklyPlan } from '@/lib/types'
import { saveWeek } from '@/app/schedule/actions'

/** What a split trains on each day. In the split someone follows, the workouts can be dragged to other days. */
export function SplitDays({ week, isCurrent }: { week: WeeklyPlan; isCurrent: boolean }) {
  const [shownWeek, setShownWeek] = useOptimistic(week)
  const [error, setError] = useState<string | null>(null)

  function handleMove(moved: WeeklyPlan) {
    setError(null)
    startTransition(async () => {
      setShownWeek(moved)
      const result = await attempt(saveWeek(moved))
      if (!result.ok) setError(result.error)
    })
  }

  return (
    <>
      {error && <Alert className="mb-3">{error}</Alert>}
      <WeekList week={shownWeek} fixedDays={isCurrent ? 0 : 7} onMove={handleMove}>
        {(split, day, id) => (
          <DayRow
            id={id}
            day={day}
            split={split}
            detail={split === REST_DAY ? undefined : getSplitOption(split).description}
          />
        )}
      </WeekList>
    </>
  )
}
