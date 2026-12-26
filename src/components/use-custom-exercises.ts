'use client'

import { useState } from 'react'
import { getExercise } from '@/lib/exercises-data'
import type { CustomExercise, Exercise } from '@/lib/types'

/**
 * The user's own exercises: the ones that came with the page (`loaded`), and the ones added on it since. `remember` takes
 * any exercise that's picked, so a new one has its name on the page right away.
 */
export function useCustomExercises(loaded: CustomExercise[]) {
  const [added, setAdded] = useState<CustomExercise[]>([])

  function remember(exercise: Exercise) {
    const isBuiltIn = getExercise(exercise.id, []) !== undefined
    if (!isBuiltIn) setAdded((prev) => [...prev.filter((e) => e.id !== exercise.id), { ...exercise, deleted: false }])
  }

  const custom = [
    // One that was deleted before it was added again counts as added.
    ...loaded.map((e) => (e.deleted ? (added.find((a) => a.id === e.id) ?? e) : e)),
    ...added.filter((a) => !loaded.some((e) => e.id === a.id)),
  ]
  return { custom, remember }
}
