import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Check, ChevronLeft, Minus } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Page, PageHeader, SectionTitle } from '@/components/ui/Page'
import { PlateMark } from '@/components/ui/PlateMark'
import { Stars } from '@/components/ui/Stars'
import { buttonStyles } from '@/components/ui/styles'
import { DAYS_OF_WEEK, addDays, dayOfWeek } from '@/lib/date'
import { plural } from '@/lib/format'
import { planningWindow } from '@/lib/schedule'
import { REST_DAY, getSplitOption } from '@/lib/splits'
import { findWeekSplit, getWeekSplit, musclesInWeek, trainingDays } from '@/lib/week-splits'
import { getDatePlans, getWeeklyPlan } from '@/lib/data/plans'
import { getToday } from '@/lib/data/session'
import type { WeeklyPlan } from '@/lib/types'
import { UseSplit } from './UseSplit'

type Params = Promise<{ splitId: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { title: getWeekSplit((await params).splitId)?.name }
}

export default async function SplitPage({ params }: { params: Params }) {
  const split = getWeekSplit((await params).splitId)
  if (!split) notFound()

  const today = await getToday()
  const [weeklyPlan, comingDates] = await Promise.all([
    getWeeklyPlan(),
    getDatePlans(addDays(today, 1), planningWindow(today).last),
  ])
  const isCurrent = findWeekSplit(weeklyPlan) === split
  // The days can have been moved around since it was picked.
  const week = isCurrent ? weeklyPlan : split.week
  const ownDates = Object.entries(comingDates).filter(([date, planned]) => planned !== week[dayOfWeek(date)]).length

  return (
    <Page>
      <PageHeader
        eyebrow={`${plural(trainingDays(week), 'day')} a week`}
        title={split.name}
        subtitle={split.summary}
        action={
          <Link href="/plan/splits" className={buttonStyles.chip}>
            <ChevronLeft size={13} /> Splits
          </Link>
        }
      />

      <Card className="relative mb-8 overflow-hidden">
        <PlateMark size={180} className="pointer-events-none absolute -right-14 -top-12 text-white/[0.05]" />
        <div className="relative">
          <div className="flex items-center gap-2">
            <Stars count={split.stars} size={18} />
            <span className="text-xs text-muted">Our rating</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed">{split.about}</p>
          <p className="mb-5 mt-3 text-sm leading-relaxed text-muted">
            <span className="font-bold text-foreground">Best if</span> {split.bestIf}.
          </p>
          <UseSplit week={split.week} weeklyPlan={weeklyPlan} isCurrent={isCurrent} ownDates={ownDates} />
        </div>
      </Card>

      <section className="mb-8">
        <SectionTitle subtitle="What you train on each day">The week</SectionTitle>
        <Card>
          <WeekList week={week} />
        </Card>
      </section>

      <section className="mb-8">
        <SectionTitle subtitle="How often each one is trained in a week">Muscles</SectionTitle>
        <Card>
          <MuscleTable week={week} />
          <p className="mt-4 border-t border-white/5 pt-3 text-xs text-muted">
            Abs fit on any day. You can add exercises for them in Plan.
          </p>
        </Card>
      </section>

      <section>
        <SectionTitle>Good to know</SectionTitle>
        <Card>
          <ul className="space-y-2.5 text-sm">
            {split.pros.map((pro) => (
              <li key={pro} className="flex gap-2.5">
                <Check size={16} strokeWidth={3} className="mt-0.5 shrink-0 text-success" aria-label="Good:" /> {pro}
              </li>
            ))}
            {split.cons.map((con) => (
              <li key={con} className="flex gap-2.5">
                <Minus size={16} strokeWidth={3} className="mt-0.5 shrink-0 text-error" aria-label="Less good:" /> {con}
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </Page>
  )
}

function WeekList({ week }: { week: WeeklyPlan }) {
  return (
    <ol className="space-y-3">
      {week.map((split, day) => {
        const option = getSplitOption(split)
        const isRest = split === REST_DAY
        return (
          <li key={day} className={`flex items-center gap-3 ${isRest ? 'text-muted' : ''}`}>
            <span className="w-9 shrink-0 text-xs font-bold text-muted">{DAYS_OF_WEEK[day].slice(0, 3)}</span>
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ${isRest ? 'bg-sunken/60' : 'bg-primary/15'}`}
              aria-hidden
            >
              {option.emoji}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold">{isRest ? 'Rest' : option.name}</span>
              {!isRest && <span className="block text-xs text-muted">{option.description}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function MuscleTable({ week }: { week: WeeklyPlan }) {
  return (
    <table className="w-full table-fixed text-center">
      <thead>
        <tr className="text-[10px] text-muted">
          <td className="w-20" />
          {DAYS_OF_WEEK.map((day) => (
            <th key={day} scope="col" className="pb-2 font-bold">
              <span aria-hidden>{day[0]}</span>
              <span className="sr-only">{day}</span>
            </th>
          ))}
          <th scope="col" className="w-9">
            <span className="sr-only">Times a week</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {musclesInWeek(week).map(({ label, days, times }) => (
          <tr key={label}>
            <th scope="row" className="py-1.5 text-left text-sm font-semibold">
              {label}
            </th>
            {days.map((trained, day) => (
              <td key={day}>
                <span className={`mx-auto block rounded-full ${trained ? 'h-3 w-3 bg-primary' : 'h-1 w-1 bg-white/20'}`} />
                <span className="sr-only">{trained ? 'Trained' : 'Not trained'}</span>
              </td>
            ))}
            <td className="text-right text-sm font-bold tabular-nums">{times}×</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
