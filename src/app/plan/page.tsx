import { LayoutGrid } from 'lucide-react'
import { cardStyles } from '@/components/ui/Card'
import { MenuLink } from '@/components/ui/MenuLink'
import { MuscleKey } from '@/components/ui/MusclePicture'
import { Page, PageHeader, SectionTitle } from '@/components/ui/Page'
import { getRoutine, isCustomRoutine } from '@/lib/routines'
import { WORKOUT_SPLIT_OPTIONS, orderWorkoutSplits } from '@/lib/splits'
import { findWeekSplit } from '@/lib/week-splits'
import { getCustomExercises } from '@/lib/data/exercises'
import { getRoutineTemplates, getWeeklyPlan } from '@/lib/data/plans'
import { getUserSettings } from '@/lib/data/settings'
import type { RoutineItem, WorkoutSplit } from '@/lib/types'
import { PlanClient } from './PlanClient'

export default async function PlanPage() {
  const [templates, customExercises, settings, weeklyPlan] = await Promise.all([
    getRoutineTemplates(),
    getCustomExercises(),
    getUserSettings(),
    getWeeklyPlan(),
  ])
  const split = findWeekSplit(weeklyPlan)

  const routines = Object.fromEntries(
    WORKOUT_SPLIT_OPTIONS.map((option) => [option.id, getRoutine(option.id, templates)])
  ) as Record<WorkoutSplit, RoutineItem[]>
  const customSplits = WORKOUT_SPLIT_OPTIONS.map((o) => o.id).filter((id) => isCustomRoutine(id, templates))

  return (
    <Page>
      <PageHeader title="Plan" subtitle="What you train in a week, and the exercises for each workout." />
      <div className={`${cardStyles} mb-8 overflow-hidden`}>
        <MenuLink
          href={split ? `/plan/splits/${split.id}` : '/plan/splits'}
          icon={<LayoutGrid size={18} />}
          title={split ? `Your split: ${split.name}` : 'Pick a split'}
          description={split ? 'Move its days, or see what it trains' : 'See what each one trains, then pick'}
        />
      </div>
      <SectionTitle subtitle="The exercises for each workout">Routines</SectionTitle>
      <MuscleKey className="mb-3" />
      <PlanClient
        splits={orderWorkoutSplits(settings.splitOrder)}
        routines={routines}
        customSplits={customSplits}
        customExercises={customExercises}
      />
    </Page>
  )
}
