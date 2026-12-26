'use client'

import { startTransition, useRef, useState, useTransition } from 'react'
import { ArrowLeftRight, CheckCheck, Loader2, Plus, Trash2 } from 'lucide-react'
import { ExerciseCard } from '@/app/tracker/TrackerClient'
import { ExerciseBrowser } from '@/components/ExerciseBrowser'
import { SplitGrid } from '@/components/SplitGrid'
import { Alert } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { SplitPicture, headerPicture } from '@/components/ui/MusclePicture'
import { PageHeader } from '@/components/ui/Page'
import { buttonStyles, inputStyles } from '@/components/ui/styles'
import { useCustomExercises } from '@/components/use-custom-exercises'
import { attempt } from '@/lib/attempt'
import { getExercise } from '@/lib/exercises-data'
import { plural } from '@/lib/format'
import { MAX_NOTE_LENGTH, WHOLE_WORKOUT } from '@/lib/notes'
import { workoutEdits } from '@/lib/past-workouts'
import { getRoutine } from '@/lib/routines'
import { DEFAULT_SETS_PER_EXERCISE, readSetValue, renumber, setsToFill } from '@/lib/sets'
import { getSplitOption } from '@/lib/splits'
import type { ActionResult, CustomExercise, IsoDate, RoutineTemplates, SetValues, WeightUnit, WorkoutDraft, WorkoutSet } from '@/lib/types'
import { deleteWorkout, draftSets, saveWorkout } from './actions'

/** Changes a workout from a day that's over. Nothing is kept until it's saved. */
export function WorkoutEditor({
  date,
  dateLabel,
  saved,
  initial,
  templates,
  customExercises,
  unit,
  onClose,
}: {
  date: IsoDate
  dateLabel: string
  /** The workout as the server has it; without sets it's still to be added. */
  saved: WorkoutDraft
  /** What to start from. */
  initial: WorkoutDraft
  templates: RoutineTemplates
  /** The exercises the user added themselves. */
  customExercises: CustomExercise[]
  unit: WeightUnit
  /** `done` says what was saved, if anything. */
  onClose: (done?: string) => void
}) {
  const [split, setSplit] = useState(initial.split)
  const [sets, setSets] = useState(initial.sets)
  const [notes, setNotes] = useState(initial.notes)
  // Every exercise that has been on the page, so their order stays put while sets come and go.
  const [exerciseIds, setExerciseIds] = useState(() => [
    ...new Set([...initial.sets.map((s) => s.exercise_id), ...Object.keys(initial.notes)]),
  ])
  const [error, setError] = useState<string | null>(null)
  const [openSheet, setOpenSheet] = useState<'split' | 'exercise' | 'delete' | null>(null)
  const [isDiscarding, setIsDiscarding] = useState(false)
  const [adding, setAdding] = useState<string | null>(null)
  const [isAdding, startAdding] = useTransition()
  const [isSaving, startSaving] = useTransition()
  const { custom, remember } = useCustomExercises(customExercises)
  // The sets that take over the value being typed (see TrackerClient).
  const fillIds = useRef<string[]>([])

  const isNew = saved.sets.length === 0
  const option = getSplitOption(split)
  const shownIds = exerciseIds.filter(
    (id) => id !== WHOLE_WORKOUT && (id in notes || sets.some((s) => s.exercise_id === id))
  )
  const undone = sets.filter((s) => !s.is_completed).length
  const plannedSets = (exerciseId: string) =>
    getRoutine(split, templates).find((item) => item.exerciseId === exerciseId)?.sets ?? DEFAULT_SETS_PER_EXERCISE

  const patchSets = (ids: string[], patch: Partial<WorkoutSet>) =>
    setSets((prev) => prev.map((s) => (ids.includes(s.id) ? { ...s, ...patch } : s)))

  function startTyping(set: WorkoutSet, field: keyof SetValues) {
    // Correcting one set leaves the others that were done alone.
    const isSettled = (s: WorkoutSet) => s.is_completed && saved.sets.some((before) => before.id === s.id)
    fillIds.current = setsToFill(sets, set, field, isSettled).map((s) => s.id)
  }

  function addSet(exerciseId: string) {
    const last = sets.findLast((s) => s.exercise_id === exerciseId)
    if (!last) return addExercise(exerciseId)
    setSets((prev) => [...prev, { ...last, id: crypto.randomUUID(), set_number: last.set_number + 1, is_completed: true }])
  }

  function addExercise(exerciseId: string) {
    setError(null)
    setOpenSheet(null)
    setAdding(exerciseId)
    startAdding(async () => {
      const result = await attempt(draftSets(date, [{ exerciseId, sets: plannedSets(exerciseId) }]))
      if (!result.ok) return setError(result.error)
      setExerciseIds((prev) => [...new Set([...prev, exerciseId])])
      setSets((prev) => [...prev, ...result.data])
    })
  }

  function removeExercise(exerciseId: string) {
    setSets((prev) => prev.filter((s) => s.exercise_id !== exerciseId))
    setNotes((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => id !== exerciseId)))
  }

  function run(action: () => Promise<ActionResult>, done: string) {
    setError(null)
    startSaving(async () => {
      const result = await attempt(action())
      // As a transition it waits for the page the server sends along, or the workout from before would show for a moment.
      if (result.ok) return startTransition(() => onClose(done))
      setOpenSheet(null)
      setError(result.error)
    })
  }

  function save() {
    if (sets.length === 0 && !isNew) return setError('There are no sets left. Add one, or delete the workout.')
    if (isNew && undone === sets.length) return setError('Tick off at least one set first.')
    const edits = workoutEdits(saved, { split, sets, notes })
    if (!edits) return onClose()
    run(() => saveWorkout(date, edits), 'Workout saved.')
  }

  function cancel() {
    if (isDiscarding || !workoutEdits(initial, { split, sets, notes })) return onClose()
    setIsDiscarding(true)
  }

  const noteField = (exerciseId: string, label: string) => (
    <textarea
      rows={initial.notes[exerciseId] ? 3 : 1}
      value={notes[exerciseId] ?? ''}
      maxLength={MAX_NOTE_LENGTH}
      onChange={(e) => setNotes((prev) => ({ ...prev, [exerciseId]: e.target.value }))}
      placeholder="Add a note"
      aria-label={`Note for ${label}`}
      className={`${inputStyles} field-sizing-content resize-none text-xs`}
    />
  )

  return (
    <>
      <PageHeader
        eyebrow={dateLabel}
        title={option.name}
        picture={<SplitPicture split={split} className={headerPicture} />}
        action={
          // The type of a new one was just picked, and its exercises came with it.
          !isNew && (
            <button type="button" onClick={() => setOpenSheet('split')} className={buttonStyles.chip}>
              <ArrowLeftRight size={13} /> Change type
            </button>
          )
        }
      />

      {/* What's typed while it's being saved would be lost. */}
      <div inert={isSaving} className="space-y-5">
        {isNew && (
          <p className="text-sm text-muted">
            Your routine, with what you lifted the time before. Change what was different, and remove what you didn’t do.
          </p>
        )}
        {undone > 0 && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3.5">
            <p className="text-xs text-foreground/80">{plural(undone, 'set')} not ticked off. Only ticked sets count.</p>
            <button
              type="button"
              onClick={() => patchSets(sets.map((s) => s.id), { is_completed: true })}
              className={`${buttonStyles.chip} shrink-0`}
            >
              <CheckCheck size={13} /> Tick all
            </button>
          </div>
        )}

        {shownIds.map((exerciseId, index) => (
          <ExerciseCard
            key={exerciseId}
            index={index}
            exercise={getExercise(exerciseId, custom)}
            sets={sets.filter((s) => s.exercise_id === exerciseId)}
            plannedSets={plannedSets(exerciseId)}
            isAdding={isAdding && adding === exerciseId}
            onAddSet={() => addSet(exerciseId)}
            onStartTyping={startTyping}
            onChange={(set, field, input) => patchSets([set.id, ...fillIds.current], { [field]: readSetValue(field, input, unit) })}
            onToggle={(set) => patchSets([set.id], { is_completed: !set.is_completed })}
            onDelete={(set) => setSets((prev) => renumber(prev.filter((s) => s.id !== set.id), set.exercise_id))}
            onRemove={() => removeExercise(exerciseId)}
            unit={unit}
          >
            {noteField(exerciseId, getExercise(exerciseId, custom)?.name ?? 'this exercise')}
          </ExerciseCard>
        ))}

        <button
          type="button"
          onClick={() => setOpenSheet('exercise')}
          disabled={isAdding}
          className={`${buttonStyles.secondary} w-full text-sm`}
        >
          {isAdding ? <Loader2 size={18} className="animate-spin text-primary" /> : <Plus size={18} className="text-primary" />}
          Add {shownIds.length > 0 ? 'another' : 'an'} exercise
        </button>

        <div className="space-y-2 rounded-2xl border border-border bg-surface p-4">
          <h3 className="text-xs font-bold text-foreground/80">About this workout</h3>
          {noteField(WHOLE_WORKOUT, 'this workout')}
        </div>

        {!isNew && (
          <button type="button" onClick={() => setOpenSheet('delete')} className={`${buttonStyles.danger} w-full text-sm`}>
            <Trash2 size={16} /> Delete workout
          </button>
        )}
      </div>

      {/* In place of the bottom navigation (see globals.css), so a tap on a tab can't throw the changes away. */}
      <div data-edit-bar className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-safe shadow-2xl">
        <div className="mx-auto max-w-lg px-4">
          {error && <Alert className="mt-3">{error}</Alert>}
          <div className="flex h-16 items-center gap-3">
            <button type="button" onClick={cancel} disabled={isSaving} className={`${buttonStyles.secondary} flex-1 text-sm`}>
              {isDiscarding ? 'Discard changes?' : 'Cancel'}
            </button>
            <button type="button" onClick={save} disabled={isSaving || isAdding} className={`${buttonStyles.primary} flex-1 py-3 text-sm`}>
              {isSaving && <Loader2 size={16} className="animate-spin" />} Save
            </button>
          </div>
        </div>
      </div>

      <Modal open={openSheet === 'split'} onClose={() => setOpenSheet(null)} title="What did you train?">
        <div className="space-y-3 pt-4">
          <p className="text-xs text-muted">Your exercises and sets stay as they are.</p>
          <SplitGrid
            selected={split}
            onPick={(next) => {
              setSplit(next)
              setOpenSheet(null)
            }}
          />
        </div>
      </Modal>

      <Modal
        open={openSheet === 'exercise'}
        onClose={() => setOpenSheet(null)}
        title="Add exercise"
        eyebrow={option.name}
      >
        <ExerciseBrowser
          scrollable
          custom={custom}
          recommended={option.targetMuscleGroups}
          isAdded={(id) => shownIds.includes(id)}
          onAdd={(exercise) => {
            remember(exercise)
            addExercise(exercise.id)
          }}
        />
      </Modal>

      <Modal open={openSheet === 'delete'} onClose={() => !isSaving && setOpenSheet(null)} title="Delete this workout?">
        <div className="space-y-4 pt-4">
          <p className="text-sm text-muted">
            This deletes the workout of {dateLabel} with its {plural(saved.sets.length, 'set')} and notes. You can’t undo it.
          </p>
          <button
            type="button"
            onClick={() => run(() => deleteWorkout(date), 'Workout deleted.')}
            disabled={isSaving}
            className={`${buttonStyles.danger} w-full disabled:opacity-50`}
          >
            {isSaving ? <Loader2 size={20} className="animate-spin" /> : <Trash2 size={20} />} Delete workout
          </button>
        </div>
      </Modal>
    </>
  )
}
