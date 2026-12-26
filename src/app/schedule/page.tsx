import { Page, PageHeader } from '@/components/ui/Page'
import { resolveRoutine } from '@/lib/routines'
import { planningWindow } from '@/lib/schedule'
import { SPLIT_OPTIONS } from '@/lib/splits'
import { findWeekSplit } from '@/lib/week-splits'
import { getCustomExercises } from '@/lib/data/exercises'
import { getDatePlans, getRoutineTemplates, getWeeklyPlan } from '@/lib/data/plans'
import { getToday } from '@/lib/data/session'
import { getCurrentWorkout } from '@/lib/data/workouts'
import type { SplitType } from '@/lib/types'
import { ScheduleClient } from './ScheduleClient'

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ show?: string | string[] }> }) {
  const [{ show }, today] = await Promise.all([searchParams, getToday()])
  const { weekStart, last } = planningWindow(today)
  const [weeklyPlan, datePlans, templates, custom, workout] = await Promise.all([
    getWeeklyPlan(),
    getDatePlans(weekStart, last),
    getRoutineTemplates(),
    getCustomExercises(),
    getCurrentWorkout(today),
  ])
  const followedSplit = findWeekSplit(weeklyPlan)?.name
  const hasStarted = workout?.date === today && workout.sets.length > 0
  const todaysProgress = hasStarted ? (workout.finished_at ? 'Finished' : 'In progress') : undefined

  const exerciseCounts = Object.fromEntries(
    SPLIT_OPTIONS.map((option) => [option.id, resolveRoutine(option.id, templates, custom).length])
  ) as Record<SplitType, number>

  return (
    <Page>
      <PageHeader
        title="Schedule"
        subtitle={
          followedSplit
            ? `Your split: ${followedSplit}. Drag a workout to move it to another day.`
            : 'Tap a day to pick its workout, or drag a workout to move it to another day.'
        }
      />
      <ScheduleClient
        today={today}
        todaysProgress={todaysProgress}
        weeklyPlan={weeklyPlan}
        datePlans={datePlans}
        exerciseCounts={exerciseCounts}
        followedSplit={followedSplit}
        startWith={show === 'week' ? 'week' : 'dates'}
      />
    </Page>
  )
}
