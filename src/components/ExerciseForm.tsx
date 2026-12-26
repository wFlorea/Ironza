'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { ChevronLeft, Loader2, Trash2 } from 'lucide-react'
import { createExercise, deleteExercise, updateExercise } from '@/app/exercises/actions'
import { attempt } from '@/lib/attempt'
import { MAX_EXERCISE_DESCRIPTION_LENGTH, MAX_EXERCISE_NAME_LENGTH } from '@/lib/custom-exercises'
import { MUSCLE_GROUPS, MUSCLE_GROUP_LABELS } from '@/lib/exercises-data'
import type { CustomExercise, Exercise, MuscleGroup } from '@/lib/types'
import { Field } from './ui/AmountField'
import { Alert } from './ui/Card'
import { SubmitButton } from './ui/SubmitButton'
import { buttonStyles, inputStyles, pillStyles } from './ui/styles'

/** Adds an exercise of the user's own, or edits (and can delete) one. */
export function ExerciseForm({
  exercise,
  initialName = '',
  initialGroup = null,
  create = createExercise,
  onBack,
  onSaved,
}: {
  /** The one to edit; without it, the form adds a new one. */
  exercise?: Exercise
  initialName?: string
  initialGroup?: MuscleGroup | null
  /** The tracker passes its own, which also works on a page from before an update. */
  create?: typeof createExercise
  onBack?: () => void
  /** Called with the new exercise after adding, or null after an edit or a delete. */
  onSaved: (added: CustomExercise | null) => void
}) {
  const [name, setName] = useState(exercise?.name ?? initialName)
  const [group, setGroup] = useState(exercise?.muscle_group ?? initialGroup)
  const [description, setDescription] = useState(exercise?.description ?? '')
  const [error, setError] = useState<string | null>(null)
  const [saving, startSaving] = useTransition()
  // A delete needs a second tap, so a slip of the thumb doesn't empty a routine.
  const [confirming, setConfirming] = useState(false)
  const [deleting, startDeleting] = useTransition()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!group) return setError('Pick the muscle it trains most.')
    const details = { name, muscle_group: group, description }
    setError(null)
    startSaving(async () => {
      const result = await attempt<CustomExercise | undefined>(exercise ? updateExercise(exercise.id, details) : create(details))
      if (!result.ok) return setError(result.error)
      onSaved(result.data ?? null)
    })
  }

  function remove(id: string) {
    if (!confirming) return setConfirming(true)
    setError(null)
    startDeleting(async () => {
      const result = await attempt(deleteExercise(id))
      if (!result.ok) return setError(result.error)
      onSaved(null)
    })
  }

  return (
    <form onSubmit={submit} className="min-h-0 space-y-4 overflow-y-auto pt-4">
      <div className="flex items-end gap-3">
        {onBack && (
          <button type="button" onClick={onBack} aria-label="Back to the list" className={`${buttonStyles.icon} mb-1.5`}>
            <ChevronLeft size={18} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <Field label="Name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus={!name}
              maxLength={MAX_EXERCISE_NAME_LENGTH}
              placeholder="e.g. Kettlebell Swing"
              autoComplete="off"
              autoCapitalize="words"
              className={inputStyles}
            />
          </Field>
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-semibold text-muted">Muscle it trains most</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Muscle it trains most">
          {MUSCLE_GROUPS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                setGroup(option)
                setError(null)
              }}
              aria-pressed={group === option}
              className={pillStyles(group === option)}
            >
              {MUSCLE_GROUP_LABELS[option]}
            </button>
          ))}
        </div>
      </div>

      <Field label="How it's done (optional)">
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={MAX_EXERCISE_DESCRIPTION_LENGTH}
          placeholder="What to remember about the technique"
          className={`${inputStyles} resize-none`}
        />
      </Field>

      {exercise && (
        <p className="text-[11px] leading-relaxed text-muted">
          Deleting it also takes it out of your routines. Workouts you&apos;ve done keep it.
        </p>
      )}

      {error && <Alert>{error}</Alert>}

      <div className="flex gap-2 pt-1">
        {exercise && (
          <button
            type="button"
            onClick={() => remove(exercise.id)}
            onBlur={() => setConfirming(false)}
            disabled={saving || deleting}
            aria-label={confirming ? `Tap again to delete ${exercise.name}` : `Delete ${exercise.name}`}
            className={`${buttonStyles.danger} shrink-0 px-5`}
          >
            {deleting ? <Loader2 size={18} className="animate-spin" /> : confirming ? 'Delete?' : <Trash2 size={18} />}
          </button>
        )}
        <SubmitButton pending={saving} pendingLabel="Saving…">
          {exercise ? 'Save changes' : 'Add exercise'}
        </SubmitButton>
      </div>
    </form>
  )
}
