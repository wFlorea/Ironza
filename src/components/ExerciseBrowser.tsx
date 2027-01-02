'use client'

import { useState } from 'react'
import { Check, Pencil, PenLine, Plus, Search, Sparkles, X } from 'lucide-react'
import type { createExercise } from '@/app/exercises/actions'
import { isOwn, isSameName } from '@/lib/custom-exercises'
import { EXERCISES, MUSCLE_GROUPS, MUSCLE_GROUP_LABELS, isMuscleGroup, searchExercises } from '@/lib/exercises-data'
import type { CustomExercise, Exercise, MuscleGroup } from '@/lib/types'
import { ExerciseForm } from './ExerciseForm'
import { ExerciseVideo } from './ExerciseVideo'
import { Modal } from './ui/Modal'
import { buttonStyles, inputStyles, pillStyles } from './ui/styles'

type Filter = 'recommended' | 'all' | 'own' | MuscleGroup

/**
 * Searchable, filterable exercise list, where people can also add their own. Used by the library page, which is where
 * those are edited and the videos are, and by the pickers in Plan, Workout, Progress and past workouts (with `onAdd`,
 * which a new exercise goes to as well).
 */
export function ExerciseBrowser({
  custom,
  recommended,
  isAdded,
  onAdd,
  create,
  scrollable = false,
}: {
  /** The exercises from outside the app's own list: the user's, and the accepted ones everyone has. */
  custom: CustomExercise[]
  /**
   * Muscle groups of the current split, most relevant first; adds a "Recommended" filter,
   * selected by default, that lists their exercises in this order. A search in it goes through
   * every exercise, theirs first, so someone can add curls to Push Day.
   */
  recommended?: MuscleGroup[]
  isAdded?: (exerciseId: string) => boolean
  onAdd?: (exercise: Exercise) => void
  /** Saves a new exercise instead of the usual action. */
  create?: typeof createExercise
  /** Scroll the list inside its container (for modals). */
  scrollable?: boolean
}) {
  const own = custom.filter(isOwn)
  const findOwnById = (id: string) => own.find((e) => e.id === id)
  // The user's own come first in their muscle group.
  const exercises: Exercise[] = [...own, ...EXERCISES, ...custom.filter((e) => e.shared)]

  const hasRecommended = recommended !== undefined && recommended.length > 0
  const firstFilter: Filter = hasRecommended ? 'recommended' : 'all'
  const [query, setQuery] = useState('')
  const [chosenFilter, setFilter] = useState<Filter>(firstFilter)
  // "Yours" is gone after deleting the last one.
  const filter = chosenFilter === 'own' && own.length === 0 ? firstFilter : chosenFilter
  // The exercise added last, so its tick pops in.
  const [justAdded, setJustAdded] = useState<string | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  /** What the form is about; stays while the form closes. Without an exercise, it adds a new one. */
  const [form, setForm] = useState<{ key: number; exercise?: CustomExercise }>({ key: 0 })

  const text = query.trim()
  function matchesFilter(e: Exercise) {
    if (filter === 'all') return true
    if (filter === 'own') return findOwnById(e.id) !== undefined
    if (filter === 'recommended') return text !== '' || recommended!.includes(e.muscle_group)
    return e.muscle_group === filter
  }
  const results = searchExercises(exercises, query, matchesFilter, filter === 'recommended' ? recommended : MUSCLE_GROUPS)
  const isListed = exercises.some((e) => isSameName(e.name, text))

  function openForm(exercise?: CustomExercise) {
    setForm(({ key }) => ({ key: key + 1, exercise }))
    setFormOpen(true)
  }

  /** Back to the list, which shows a new exercise the way a search for it does. */
  function closeForm(added: CustomExercise | null) {
    setFormOpen(false)
    if (!added) return
    setQuery(added.name)
    setFilter(firstFilter)
    setJustAdded(added.id)
    onAdd?.(added)
  }

  const formView = (
    <ExerciseForm
      key={form.key}
      exercise={form.exercise}
      // "tire flip" becomes "Tire Flip", like the names in the list.
      initialName={text.replace(/(^|\s)\S/g, (start) => start.toUpperCase())}
      initialGroup={isMuscleGroup(filter) ? filter : null}
      create={create}
      onBack={scrollable ? () => setFormOpen(false) : undefined}
      onSaved={closeForm}
    />
  )
  // In a sheet, the form takes the place of the list.
  if (scrollable && formOpen) return formView

  const addYourOwn = !isListed && (
    <button type="button" onClick={() => openForm()} className={`${buttonStyles.secondary} w-full text-sm`}>
      <PenLine size={16} className="shrink-0" />
      <span className="truncate">{text ? `Add “${text}” yourself` : 'Add your own exercise'}</span>
    </button>
  )

  return (
    <div className={scrollable ? 'flex min-h-0 flex-1 flex-col' : ''}>
      <div className="relative my-3">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search exercises (e.g. bench press, squat, row)"
          aria-label="Search exercises"
          // The browser's own clear button would sit on top of ours.
          className={`${inputStyles} py-2.5 pl-10 pr-9 text-xs [&::-webkit-search-cancel-button]:hidden`}
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Wraps instead of scrolling sideways, so every filter stays visible on a phone. */}
      <div className="flex flex-wrap gap-1.5 pb-2" role="group" aria-label="Filter by muscle group">
        {hasRecommended && (
          <button type="button" onClick={() => setFilter('recommended')} className={pillStyles(filter === 'recommended')} aria-pressed={filter === 'recommended'}>
            <Sparkles size={12} /> Recommended
          </button>
        )}
        <button type="button" onClick={() => setFilter('all')} className={pillStyles(filter === 'all')} aria-pressed={filter === 'all'}>
          All ({exercises.length})
        </button>
        {own.length > 0 && (
          <button type="button" onClick={() => setFilter('own')} className={pillStyles(filter === 'own')} aria-pressed={filter === 'own'}>
            Yours ({own.length})
          </button>
        )}
        {MUSCLE_GROUPS.map((group) => (
          <button key={group} type="button" onClick={() => setFilter(group)} className={pillStyles(filter === group)} aria-pressed={filter === group}>
            {MUSCLE_GROUP_LABELS[group]}
          </button>
        ))}
      </div>

      {!onAdd && <div className="py-2">{addYourOwn}</div>}

      <ul className={`space-y-2 py-2 ${scrollable ? 'flex-1 overflow-y-auto pr-1' : ''}`}>
        {results.length === 0 ? (
          <li className="py-10 text-center text-xs text-muted">No exercises match your search.</li>
        ) : (
          results.map((exercise) => {
            const added = isAdded?.(exercise.id) ?? false
            const mine = findOwnById(exercise.id)
            return (
              <li
                key={exercise.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition-colors ${
                  added ? 'border-success/30 bg-success/10' : 'border-border bg-sunken'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="min-w-0 text-sm font-bold text-white">{exercise.name}</h3>
                    <span className="rounded bg-surface px-2 py-0.5 text-[10px] text-foreground/60">
                      {MUSCLE_GROUP_LABELS[exercise.muscle_group]}
                    </span>
                    {mine && (
                      <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
                        Yours
                      </span>
                    )}
                    {mine?.suggestion === 'waiting' && !onAdd && <span className="text-[10px] text-muted">Suggested</span>}
                  </div>
                  {exercise.description && (
                    <p className={`mt-1 text-xs text-muted ${onAdd ? 'line-clamp-1' : 'whitespace-pre-wrap'}`}>
                      {exercise.description}
                    </p>
                  )}
                </div>

                {exercise.video && !onAdd && <ExerciseVideo name={exercise.name} video={exercise.video} />}

                {mine && !onAdd && (
                  <button type="button" onClick={() => openForm(mine)} aria-label={`Edit ${exercise.name}`} className={buttonStyles.icon}>
                    <Pencil size={16} />
                  </button>
                )}

                {onAdd && (
                  <button
                    type="button"
                    onClick={() => {
                      setJustAdded(exercise.id)
                      onAdd(exercise)
                    }}
                    disabled={added}
                    aria-label={added ? `${exercise.name} already added` : `Add ${exercise.name}`}
                    className={`press flex h-9 w-9 shrink-0 items-center justify-center rounded-xl [--press-scale:0.85] ${
                      added
                        ? 'cursor-default bg-success/20 text-success'
                        : 'bg-primary-solid text-on-primary shadow-md shadow-primary/20 hover:bg-primary-hover'
                    }`}
                  >
                    {added ? (
                      <Check size={18} strokeWidth={3} className={justAdded === exercise.id ? 'animate-pop' : ''} />
                    ) : (
                      <Plus size={18} />
                    )}
                  </button>
                )}
              </li>
            )
          })
        )}
        {onAdd && addYourOwn && <li>{addYourOwn}</li>}
      </ul>

      {!scrollable && (
        <Modal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          title={form.exercise ? 'Edit exercise' : 'Add your own exercise'}
        >
          {formView}
        </Modal>
      )}
    </div>
  )
}
