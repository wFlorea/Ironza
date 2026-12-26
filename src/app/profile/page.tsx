import Link from 'next/link'
import { BookOpen, Crown, ListChecks, PackageCheck, Settings, TrendingUp } from 'lucide-react'
import { Card, StatItem, cardStyles } from '@/components/ui/Card'
import { Logo } from '@/components/ui/Logo'
import { MenuLink } from '@/components/ui/MenuLink'
import { Page, SectionTitle } from '@/components/ui/Page'
import { buttonStyles } from '@/components/ui/styles'
import { mondayOf, monthOf } from '@/lib/date'
import { plural } from '@/lib/format'
import { countExerciseSuggestions } from '@/lib/data/exercises'
import { countWaitingProducts, isAdmin } from '@/lib/data/products'
import { getDisplayName, getToday, requireUser } from '@/lib/data/session'
import { getUserSettings } from '@/lib/data/settings'
import { getWeightLog } from '@/lib/data/weight'
import { getWorkoutHistory } from '@/lib/data/workouts'
import { APP_VERSION } from '@/lib/version'
import { GymHistoryCalendar } from './GymHistoryCalendar'
import { SignOutForm } from './SignOutForm'
import { WeightHistory } from './WeightHistory'

export default async function ProfilePage() {
  const [user, today, history, weightLog, settings] = await Promise.all([
    requireUser(),
    getToday(),
    getWorkoutHistory(),
    getWeightLog(),
    getUserSettings(),
  ])

  const reviewer = isAdmin(user)
  const [waitingProducts, waitingExercises] = reviewer
    ? await Promise.all([countWaitingProducts(), countExerciseSuggestions()])
    : [0, 0]
  const name = getDisplayName(user)
  const gymDates = history.filter((day) => day.completedSets > 0).map((day) => day.date)
  const thisMonth = gymDates.filter((date) => monthOf(date) === monthOf(today)).length
  const totalSets = history.reduce((sum, day) => sum + day.completedSets, 0)

  return (
    <Page>
      <header className="relative mb-6 flex flex-col items-center pt-2 text-center">
        <Link href="/settings" aria-label="Settings" className={`${buttonStyles.icon} absolute right-0 top-0`}>
          <Settings size={18} />
        </Link>
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-solid font-display text-[2rem] font-bold text-on-primary shadow-[0_0_40px_-8px_var(--color-primary)] ring-4 ring-primary/25">
          {name.charAt(0).toUpperCase()}
        </div>
        <h1 className="mt-4 max-w-full truncate font-display text-[1.75rem] font-bold leading-tight">{name}</h1>
        {user.email && <p className="max-w-full truncate text-sm text-muted">{user.email}</p>}
      </header>

      <Card className="mb-8 py-4">
        <dl className="grid grid-cols-3 text-center">
          <StatItem value={gymDates.length} label="Workouts" />
          <StatItem value={thisMonth} label="This month" />
          <StatItem value={totalSets} label="Sets done" />
        </dl>
      </Card>

      <section className="mb-8">
        <SectionTitle subtitle="Your weekly check-ins">Weight history</SectionTitle>
        <WeightHistory
          entries={weightLog}
          thisWeek={mondayOf(today)}
          currentWeight={settings.body.weight}
          unit={settings.weightUnit}
          healthConsent={settings.healthConsent}
        />
      </section>

      <section className="mb-8">
        <SectionTitle subtitle="Tap a day to see its workout, correct it, or add one you forgot">Gym history</SectionTitle>
        <GymHistoryCalendar today={today} gymDates={gymDates} />
      </section>

      <nav aria-label="More" className={`${cardStyles} mb-8 divide-y divide-white/5 overflow-hidden`}>
        <MenuLink
          href="/progress"
          icon={<TrendingUp size={18} />}
          title="Progress"
          description="Your heaviest lifts, workout by workout"
        />
        <MenuLink
          href="/exercises"
          icon={<BookOpen size={18} />}
          title="Exercise library"
          description="Technique tips, and your own exercises"
        />
        {reviewer && (
          <MenuLink
            href="/admin/products"
            icon={<PackageCheck size={18} />}
            title="Products to check"
            description={`${plural(waitingProducts, 'product')} waiting`}
          />
        )}
        {reviewer && (
          <MenuLink
            href="/admin/exercises"
            icon={<ListChecks size={18} />}
            title="Exercises to check"
            description={`${plural(waitingExercises, 'exercise')} waiting`}
          />
        )}
        {reviewer && (
          <MenuLink href="/admin/pro" icon={<Crown size={18} />} title="Pro members" description="Give someone Pro, or take it away" />
        )}
      </nav>

      <SignOutForm />

      <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted">
        <Logo size={16} className="rounded-[22%]" />
        Ironza {APP_VERSION}
      </p>
    </Page>
  )
}
