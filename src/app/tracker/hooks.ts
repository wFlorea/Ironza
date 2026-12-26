'use client'

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import type { ActionResult, SetValues, WorkoutSet } from '@/lib/types'
import type { SetPatch } from './actions'
import {
  enqueue,
  isOffline,
  onRejected,
  pendingChanges,
  pendingCount,
  sendChanges,
  subscribe,
  type TrackerChange,
} from './outbox'

const SAVE_DELAY_MS = 600
const OFFLINE_MESSAGE = 'Could not reach the server. Check your connection and try again.'

/**
 * Saves changes to sets and notes through the outbox, so they survive a lost connection: typing is debounced, and anything still
 * being typed is queued when the page is hidden or left. On mount, `onUnsent` gets the changes to this workout that
 * the server doesn't have yet (e.g. logged without signal before the app was closed), to show them.
 */
export function useSetPersistence(
  logId: string,
  onError: (message: string) => void,
  onUnsent: (changes: TrackerChange[]) => void
) {
  const queuedSaves = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; run: () => void }>())
  const pending = useSyncExternalStore(subscribe, pendingCount, () => 0)
  const offline = useSyncExternalStore(subscribe, isOffline, () => false)

  useEffect(() => onRejected(onError), [onError])

  useEffect(() => {
    const unsent = pendingChanges(logId)
    if (unsent.length > 0) onUnsent(unsent)
  }, [logId, onUnsent])

  /** Calls a server action that needs a connection and reports any failure through `onError`. */
  const run = useCallback(
    async <T>(action: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> => {
      try {
        const result = await action()
        if (!result.ok) onError(result.error)
        return result
      } catch {
        onError(OFFLINE_MESSAGE)
        return { ok: false, error: OFFLINE_MESSAGE }
      }
    },
    [onError]
  )

  /** Creates a set with an id made here; resolves to the saved set, or null if the server turned it down. */
  const createSet = useCallback(
    async (setId: string, exerciseId: string, values: SetValues): Promise<WorkoutSet | null> => {
      const result = await enqueue({ kind: 'create', logId, setId, exerciseId, values })
      return result.ok ? (result.data ?? null) : null
    },
    [logId]
  )

  const cancelQueued = useCallback((setId: string) => {
    for (const [key, entry] of queuedSaves.current) {
      if (key.startsWith(`${setId}:`)) {
        clearTimeout(entry.timer)
        queuedSaves.current.delete(key)
      }
    }
  }, [])

  /** Saves a field after the user stops typing. */
  const saveLater = useCallback(
    (setId: string, field: keyof SetValues, value: number) => {
      const key = `${setId}:${field}`
      const queued = queuedSaves.current
      clearTimeout(queued.get(key)?.timer)
      const save = () => {
        queued.delete(key)
        void enqueue({ kind: 'update', logId, setId, patch: { [field]: value } })
      }
      queued.set(key, { timer: setTimeout(save, SAVE_DELAY_MS), run: save })
    },
    [logId]
  )

  /** Resolves to false only when the server turned the change down. */
  const saveNow = useCallback(
    async (setId: string, patch: SetPatch) => (await enqueue({ kind: 'update', logId, setId, patch })).ok,
    [logId]
  )

  const deleteSet = useCallback(
    async (setId: string) => {
      cancelQueued(setId)
      return (await enqueue({ kind: 'delete', logId, setId })).ok
    },
    [cancelQueued, logId]
  )

  /** Saves a journal note; like a set, it waits on the phone without a connection. */
  const saveNote = useCallback(
    (exerciseId: string, note: string) => enqueue({ kind: 'note', logId, exerciseId, note }),
    [logId]
  )

  /** Queues what is still being typed right away. */
  const queueTyping = useCallback(() => {
    const saves = [...queuedSaves.current.values()]
    for (const entry of saves) clearTimeout(entry.timer)
    for (const entry of saves) entry.run()
  }, [])

  /** Sends every change now; resolves to false when some could not reach the server. */
  const flush = useCallback(async () => {
    queueTyping()
    return sendChanges()
  }, [queueTyping])

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') queueTyping()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', queueTyping)
    // Sends what is left from before, including other days' workouts.
    void sendChanges()
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', queueTyping)
      queueTyping()
    }
  }, [queueTyping])

  return { pending, offline, run, createSet, saveLater, saveNow, deleteSet, saveNote, flush }
}
