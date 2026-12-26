import { notFound, redirect } from 'next/navigation'
import { Page } from '@/components/ui/Page'
import { dayOfWeek } from '@/lib/date'
import { getExercise } from '@/lib/exercises-data'
import { isPastDay } from '@/lib/past-workouts'
import { getCustomExercises } from '@/lib/data/exercises'
import { getRoutineTemplates, getWeeklyPlan } from '@/lib/data/plans'
import { getToday } from '@/lib/data/session'
import { getUserSettings } from '@/lib/data/settings'
import { getPastWorkout } from '@/lib/data/workouts'
import { WorkoutDayClient } from './WorkoutDayClient'

export const metadata = { title: 'Workout' }

/** The workout of a day that's over, to look back at, correct, or add if it was forgotten. */
export default async function WorkoutDayPage({
  params,
  searchParams,
}: {
  params: Promise<{ date: string }>
  /** `from`: the exercise whose progress page it was opened from. */
  searchParams: Promise<{ from?: string | string[] }>
}) {
  const [{ date }, { from }, today] = await Promise.all([params, searchParams, getToday()])
  if (date === today) redirect('/tracker')
  if (!isPastDay(date, today)) notFound()

  const [workout, weeklyPlan, templates, customExercises, { weightUnit }] = await Promise.all([
    getPastWorkout(date),
    getWeeklyPlan(),
    getRoutineTemplates(),
    getCustomExercises(),
    getUserSettings(),
  ])
  const exercise = typeof from === 'string' ? getExercise(from, customExercises) : undefined

  return (
    <Page>
      <WorkoutDayClient
        key={date}
        date={date}
        workout={workout}
        plannedSplit={workout?.split ?? weeklyPlan[dayOfWeek(date)]}
        templates={templates}
        customExercises={customExercises}
        unit={weightUnit}
        backTo={exercise ? { href: `/progress/${exercise.id}`, label: 'Progress' } : { href: '/profile', label: 'Profile' }}
      />
    </Page>
  )
}
