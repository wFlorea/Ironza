import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cardStyles } from '@/components/ui/Card'
import { MuscleKey, SplitPicture } from '@/components/ui/MusclePicture'
import { Page, PageHeader } from '@/components/ui/Page'
import { Stars } from '@/components/ui/Stars'
import { buttonStyles } from '@/components/ui/styles'
import { DAYS_OF_WEEK } from '@/lib/date'
import { plural } from '@/lib/format'
import { REST_DAY } from '@/lib/splits'
import { WEEK_SPLITS, findWeekSplit, musclesInWeek, trainingDays } from '@/lib/week-splits'
import { getWeeklyPlan } from '@/lib/data/plans'
import type { WeekSplit, WeeklyPlan } from '@/lib/types'

export const metadata = { title: 'Splits' }

/** The menu of ready-made splits, best first. */
export default async function SplitsPage() {
  const weeklyPlan = await getWeeklyPlan()
  const current = findWeekSplit(weeklyPlan)

  return (
    <Page>
      <PageHeader
        title="Splits"
        subtitle="A split is how you divide your workouts over the week. Pick one, and your week fills in by itself."
        action={
          <Link href="/plan" className={buttonStyles.chip}>
            <ChevronLeft size={13} /> Plan
          </Link>
        }
      />
      <p className="mb-2 text-xs text-muted">
        New to the gym? Start with Full Body. The stars are our own rating, for people who already train.
      </p>
      <MuscleKey className="mb-4" />

      <ul className="space-y-3">
        {WEEK_SPLITS.map((split) => (
          <li key={split.id}>
            <SplitCard split={split} week={split === current ? weeklyPlan : split.week} isCurrent={split === current} />
          </li>
        ))}
      </ul>
    </Page>
  )
}

function SplitCard({ split, week, isCurrent }: { split: WeekSplit; week: WeeklyPlan; isCurrent: boolean }) {
  const badge = isCurrent ? 'Your split' : split.forBeginners ? 'Good first split' : null
  return (
    <Link
      href={`/plan/splits/${split.id}`}
      className={`${cardStyles} press block p-4 hover:border-primary/60 [--press-scale:0.98] ${isCurrent ? 'border-primary' : ''}`}
    >
      <span className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-base font-black text-white">{split.name}</span>
          {badge && (
            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">{badge}</span>
          )}
        </span>
        <Stars count={split.stars} />
      </span>
      <span className="mt-0.5 block text-xs text-muted">{split.summary}</span>
      <WeekStrip week={week} />
      <span className="mt-3 flex items-center justify-between gap-3 text-xs font-bold text-foreground/80">
        <span>
          {plural(trainingDays(week), 'day')} a week, {howOften(week)}
        </span>
        <ChevronRight size={16} className="shrink-0 text-muted" />
      </span>
    </Link>
  )
}

/** "every muscle twice", from the muscle that's trained least. */
function howOften(week: WeeklyPlan): string {
  const least = Math.min(...musclesInWeek(week).map(({ times }) => times))
  return least === 1 ? 'most muscles once' : `every muscle ${least === 2 ? 'twice' : `${least} times`}`
}

/** The week at a glance: what each day trains, and a dash for a rest day. */
function WeekStrip({ week }: { week: WeeklyPlan }) {
  return (
    <span className="mt-3 grid grid-cols-7 gap-1.5 text-center" aria-hidden>
      {week.map((split, day) => (
        <span key={day}>
          <span className="mb-1 block text-[10px] font-bold text-muted">{DAYS_OF_WEEK[day][0]}</span>
          {split === REST_DAY ? (
            <span className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-border text-lg text-muted">
              –
            </span>
          ) : (
            <SplitPicture split={split} className="aspect-square rounded-xl" />
          )}
        </span>
      ))}
    </span>
  )
}
