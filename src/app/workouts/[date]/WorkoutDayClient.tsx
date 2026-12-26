'use client'

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import Link from 'next/link'
import { CalendarPlus, Check, ChevronLeft, Loader2, NotebookPen, Pencil, Plus } from 'lucide-react'
import { refreshPage } from '@/app/actions'
import { pendingChanges, sendChanges, subscribe } from '@/app/tracker/outbox'
import { SplitGrid } from '@/components/SplitGrid'
import { Alert, Card, StatItem, cardStyles } from '@/components/ui/Card'
import { SplitPicture, headerPicture } from '@/components/ui/MusclePicture'
import { PageHeader } from '@/components/ui/Page'
import { buttonStyles } from '@/components/ui/styles'
import { attempt } from '@/lib/attempt'
import { formatDate } from '@/lib/date'
import { getExercise } from '@/lib/exercises-data'
import { formatWeight, plural } from '@/lib/format'
import { WHOLE_WORKOUT } from '@/lib/notes'
import { getRoutine } from '@/lib/routines'
import { getSplitOption, isWorkoutSplit } from '@/lib/splits'
import type { CustomExercise, IsoDate, PastWorkout, RoutineTemplates, SplitType, WeightUnit, WorkoutDraft, WorkoutSet, WorkoutSplit } from '@/lib/types'
import { fromKg } from '@/lib/units'
import { draftSets } from './actions'
import { WorkoutEditor } from './WorkoutEditor'

export function WorkoutDayClient({
  date,
  workout,
  plannedSplit,
  templates,
  customExercises,
  unit,
  backTo,
}: {
  date: IsoDate
  /** Null when nothing was logged or planned for just this day. */
  workout: PastWorkout | null
  plannedSplit: SplitType
  templates: RoutineTemplates
  /** The exercises the user added themselves. */
  customExercises: CustomExercise[]
  unit: WeightUnit
  backTo: { href: string; label: string }
}) {
  // What the editor starts from; null while it's closed.
  const [draft, setDraft] = useState<WorkoutDraft | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const unsent = useUnsentChanges(workout?.id)
  const saved = workout ?? { split: plannedSplit, sets: [], notes: {} }
  const dateLabel = formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  // The editor and the workout are pages of their own to look at, so each starts at the top.
  const shownDraft = useRef(draft)
  useLayoutEffect(() => {
    if (shownDraft.current !== draft) window.scrollTo(0, 0)
    shownDraft.current = draft
  }, [draft])

  function show(nextDraft: WorkoutDraft | null, nextMessage: string | null = null) {
    setDraft(nextDraft)
    setMessage(nextMessage)
  }

  if (draft) {
    return (
      <WorkoutEditor
        date={date}
        dateLabel={dateLabel}
        saved={saved}
        initial={draft}
        templates={templates}
        customExercises={customExercises}
        unit={unit}
        onClose={(done) => show(null, done)}
      />
    )
  }

  const hasSets = saved.sets.length > 0
  return (
    <>
      <PageHeader
        eyebrow={dateLabel}
        title={hasSets ? getSplitOption(saved.split).name : 'No workout'}
        picture={hasSets && <SplitPicture split={saved.split} className={headerPicture} />}
        action={
          <Link href={backTo.href} className={buttonStyles.chip}>
            <ChevronLeft size={13} /> {backTo.label}
          </Link>
        }
      />
      <div className="space-y-4">
        {message && <Alert tone="success">{message}</Alert>}
        {unsent > 0 && (
          <Alert tone="info">
            {plural(unsent, 'change')} to this workout {unsent === 1 ? 'is' : 'are'} still on this phone. You can edit it once{' '}
            {unsent === 1 ? 'it’s' : 'they’re'} sent, which happens as soon as there’s a connection.
          </Alert>
        )}
        {hasSets ? (
          <>
            <WorkoutTotals sets={saved.sets} unit={unit} />
            <button type="button" onClick={() => show(saved)} disabled={unsent > 0} className={`${buttonStyles.secondary} w-full text-sm`}>
              <Pencil size={16} className="text-primary" /> Edit workout
            </button>
            <WorkoutLog workout={saved} customExercises={customExercises} unit={unit} />
          </>
        ) : (
          <AddWorkout
            date={date}
            plannedSplit={plannedSplit}
            templates={templates}
            onReady={(split, sets) => show({ ...saved, split, sets })}
          />
        )}
      </div>
    </>
  )
}

/**
 * How many changes to the workout are still on this phone, logged in the tracker without a connection. They get sent, and
 * once they're through the page loads again with them in it.
 */
function useUnsentChanges(logId: string | undefined): number {
  const unsent = useSyncExternalStore(
    subscribe,
    () => (logId ? pendingChanges(logId).length : 0),
    () => 0
  )
  useEffect(() => void sendChanges(), [])

  const before = useRef(0)
  useEffect(() => {
    if (before.current > 0 && unsent === 0) refreshPage().catch(console.error)
    before.current = unsent
  }, [unsent])
  return unsent
}

function WorkoutTotals({ sets, unit }: { sets: WorkoutSet[]; unit: WeightUnit }) {
  const done = sets.filter((s) => s.is_completed)
  const volumeKg = done.reduce((sum, s) => sum + s.actual_weight * s.actual_reps, 0)
  return (
    <Card className="py-4">
      <dl className="grid grid-cols-3 text-center">
        <StatItem value={done.length} label="Sets done" />
        <StatItem value={new Set(done.map((s) => s.exercise_id)).size} label="Exercises" />
        <StatItem value={Math.round(fromKg(volumeKg, unit)).toLocaleString('en-GB')} label={`Volume (${unit})`} />
      </dl>
    </Card>
  )
}

/** The workout as it was logged, exercise by exercise. */
function WorkoutLog({ workout, customExercises, unit }: { workout: WorkoutDraft; customExercises: CustomExercise[]; unit: WeightUnit }) {
  const { [WHOLE_WORKOUT]: workoutNote, ...notes } = workout.notes
  const exerciseIds = [...new Set([...workout.sets.map((s) => s.exercise_id), ...Object.keys(notes)])]
  return (
    <>
      {exerciseIds.map((exerciseId) => {
        const sets = workout.sets.filter((s) => s.exercise_id === exerciseId)
        const name = getExercise(exerciseId, customExercises)?.name ?? sets[0]?.exercise_name ?? 'Exercise'
        return (
          <section key={exerciseId} aria-label={name} className={`${cardStyles} space-y-3 p-4`}>
            <h2 className="font-bold text-white">{name}</h2>
            {sets.length > 0 && (
              <ol className="flex flex-wrap gap-2">
                {sets.map((set) => (
                  <li
                    key={set.id}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold tabular-nums ${
                      set.is_completed ? 'border-border bg-sunken text-white' : 'border-dashed border-border text-muted'
                    }`}
                  >
                    {set.is_completed && <Check size={12} strokeWidth={3} className="text-success" aria-hidden />}
                    {set.actual_weight > 0 ? `${formatWeight(set.actual_weight, unit)} × ${set.actual_reps}` : plural(set.actual_reps, 'rep')}
                    {!set.is_completed && <span className="font-normal">not done</span>}
                  </li>
                ))}
              </ol>
            )}
            {notes[exerciseId] && <Note>{notes[exerciseId]}</Note>}
          </section>
        )
      })}
      {workoutNote && (
        <section className={`${cardStyles} space-y-3 p-4`}>
          <h2 className="font-bold text-white">About this workout</h2>
          <Note>{workoutNote}</Note>
        </section>
      )}
    </>
  )
}

function Note({ children }: { children: string }) {
  return (
    <p className="flex items-start gap-2 text-xs leading-relaxed text-foreground/80">
      <NotebookPen size={14} className="mt-0.5 shrink-0 text-muted" />
      <span className="min-w-0 whitespace-pre-wrap break-words">{children}</span>
    </p>
  )
}

/** Fills in a workout for a day that has none. */
function AddWorkout({
  date,
  plannedSplit,
  templates,
  onReady,
}: {
  date: IsoDate
  plannedSplit: SplitType
  templates: RoutineTemplates
  onReady: (split: WorkoutSplit, sets: WorkoutSet[]) => void
}) {
  const [error, setError] = useState<string | null>(null)
  const [picked, setPicked] = useState<WorkoutSplit | null>(null)
  const [isPending, startTransition] = useTransition()
  const opening = isPending ? picked : null

  function pick(split: WorkoutSplit) {
    setError(null)
    setPicked(split)
    startTransition(async () => {
      const result = await attempt(draftSets(date, getRoutine(split, templates)))
      if (result.ok) onReady(split, result.data)
      else setError(result.error)
    })
  }

  return (
    <Card className="space-y-5">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
          <CalendarPlus size={26} />
        </div>
        <h2 className="text-lg font-black text-white">Trained, but forgot to log it?</h2>
        <p className="text-sm leading-relaxed text-muted">
          Pick what you did. It opens with what you lifted the time before, so you only change what was different.
        </p>
      </div>
      {error && <Alert>{error}</Alert>}
      {isWorkoutSplit(plannedSplit) && (
        <button type="button" onClick={() => pick(plannedSplit)} disabled={isPending} className={`${buttonStyles.primary} w-full`}>
          {opening === plannedSplit ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
          Add {getSplitOption(plannedSplit).name}
        </button>
      )}
      <div className="space-y-2">
        {isWorkoutSplit(plannedSplit) && <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Did something else?</h3>}
        <SplitGrid onPick={pick} opening={opening} without={plannedSplit} />
      </div>
    </Card>
  )
}
