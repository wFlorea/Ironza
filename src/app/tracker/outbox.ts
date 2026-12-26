// Changes to sets and notes are kept on the device first and sent to the server one by one, in order, so the tracker keeps
// working without signal or while the database is down: what can't be saved waits in localStorage and goes out once that
// works again, even if the app was closed in between. Every change can safely be sent twice.

import { getExercise } from '@/lib/exercises-data'
import type { ActionResult, SetValues, WorkoutSet } from '@/lib/types'
import type { SetPatch } from './actions'
import { addSet, removeSet, saveNote, updateSet } from './server'

export type SetChange =
  | { kind: 'create'; logId: string; setId: string; exerciseId: string; values: SetValues }
  | { kind: 'update'; logId: string; setId: string; patch: SetPatch }
  | { kind: 'delete'; logId: string; setId: string }

/** A journal note as it was last written; empty removes it. */
export type NoteChange = { kind: 'note'; logId: string; exerciseId: string; note: string }

export type TrackerChange = SetChange | NoteChange

type Result = ActionResult<WorkoutSet | undefined>

const STORAGE_KEY = 'ironza:set-changes'
/** The key from before the rename to Ironza; changes still waiting under it are picked up once. */
const OLD_STORAGE_KEY = 'gymbrogress:set-changes'
const FIRST_RETRY_MS = 2_000
const MAX_RETRY_MS = 30_000

let queue: TrackerChange[] | null = null
/** The change on its way to the server; it stays first in the queue until the server answers. */
let sending: TrackerChange | null = null
let draining: Promise<void> | null = null
let offline = false
let retryTimer: ReturnType<typeof setTimeout> | undefined
let retryDelay = FIRST_RETRY_MS
const waiters = new Map<TrackerChange, ((result: Result) => void)[]>()
const listeners = new Set<() => void>()
const errorListeners = new Set<(message: string) => void>()

const isSetChange = (value: unknown): value is SetChange =>
  typeof value === 'object' &&
  value !== null &&
  ['create', 'update', 'delete'].includes((value as SetChange).kind) &&
  typeof (value as SetChange).logId === 'string' &&
  typeof (value as SetChange).setId === 'string'

const isNoteChange = (value: unknown): value is NoteChange =>
  typeof value === 'object' &&
  value !== null &&
  (value as NoteChange).kind === 'note' &&
  typeof (value as NoteChange).logId === 'string' &&
  typeof (value as NoteChange).exerciseId === 'string' &&
  typeof (value as NoteChange).note === 'string'

const isTrackerChange = (value: unknown): value is TrackerChange => isSetChange(value) || isNoteChange(value)

/** The queue, read from localStorage the first time. */
function load(): TrackerChange[] {
  if (queue) return queue
  queue = []
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(OLD_STORAGE_KEY) ?? '[]')
    if (Array.isArray(saved)) queue = saved.filter(isTrackerChange)
    if (localStorage.getItem(OLD_STORAGE_KEY) !== null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(queue))
      localStorage.removeItem(OLD_STORAGE_KEY)
    }
  } catch {
    // Unreadable or blocked storage: start empty.
  }
  window.addEventListener('online', () => void drain())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void drain()
  })
  return queue
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue ?? []))
  } catch {
    // Without storage the changes still go out while the page stays open.
  }
  listeners.forEach((listener) => listener())
}

/** Forgets the waiting changes when the user leaves, so their sets and notes don't stay on a device someone else may use. */
export function clearOutbox() {
  // Emptied in place: a send in progress works on this same array.
  load().length = 0
  try {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(OLD_STORAGE_KEY)
  } catch {
    // Blocked storage has nothing to remove.
  }
  listeners.forEach((listener) => listener())
}

function setOffline(value: boolean) {
  if (offline === value) return
  offline = value
  listeners.forEach((listener) => listener())
}

function settle(change: TrackerChange, result: Result) {
  waiters.get(change)?.forEach((resolve) => resolve(result))
  waiters.delete(change)
}

function send(change: TrackerChange): Promise<Result> {
  switch (change.kind) {
    case 'create':
      return addSet(change.logId, change.setId, change.exerciseId, change.values)
    case 'update':
      return updateSet(change.setId, change.patch)
    case 'delete':
      return removeSet(change.setId)
    case 'note':
      return saveNote(change.logId, change.exerciseId, change.note)
  }
}

/** Sends the queue in order; stops at the first change that can't be saved right now and tries again later. */
function drain(): Promise<void> {
  draining ??= (async () => {
    clearTimeout(retryTimer)
    retryTimer = undefined
    const changes = load()
    while (changes.length > 0) {
      const change = changes[0]
      sending = change
      // Null when the server couldn't be reached.
      const result = await send(change).catch(() => null)
      if (!result || (!result.ok && result.temporary)) {
        sending = null
        setOffline(true)
        retryTimer = setTimeout(() => {
          retryTimer = undefined
          void drain()
        }, retryDelay)
        retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS)
        return
      }
      sending = null
      retryDelay = FIRST_RETRY_MS
      changes.shift()
      if (!result.ok && change.kind === 'create') {
        // The set was never made, so its later edits have nothing to change.
        for (const unneeded of changes.filter((c) => c.kind !== 'note' && c.setId === change.setId)) {
          changes.splice(changes.indexOf(unneeded), 1)
          settle(unneeded, { ok: true, data: undefined })
        }
      }
      save()
      setOffline(false)
      if (!result.ok) errorListeners.forEach((listener) => listener(result.error))
      settle(change, result)
    }
  })().finally(() => {
    draining = null
  })
  return draining
}

/**
 * Adds a change to the queue and starts sending it. Resolves with the server's answer, which may come much later;
 * changes that turn out to be unneeded (edits to a set deleted before it reached the server) resolve as done.
 */
export function enqueue(change: TrackerChange): Promise<Result> {
  const changes = load()
  const done = new Promise<Result>((resolve) => {
    const last = changes.at(-1)
    const unsentNote =
      change.kind === 'note' &&
      changes.find(
        (c): c is NoteChange =>
          c.kind === 'note' && c.logId === change.logId && c.exerciseId === change.exerciseId && c !== sending
      )
    if (unsentNote) {
      // Only the latest text of a note matters.
      unsentNote.note = change.note
      waiters.set(unsentNote, [...(waiters.get(unsentNote) ?? []), resolve])
    } else if (change.kind === 'update' && last?.kind === 'update' && last.setId === change.setId && last !== sending) {
      // Typing in a set while offline adds up to one change, not one per keystroke.
      last.patch = { ...last.patch, ...change.patch }
      waiters.set(last, [...(waiters.get(last) ?? []), resolve])
    } else if (
      change.kind === 'delete' &&
      changes.some((c) => c.kind === 'create' && c.setId === change.setId && c !== sending)
    ) {
      // The set never reached the server: forget it instead of creating and deleting it.
      for (const unneeded of changes.filter((c) => c.kind !== 'note' && c.setId === change.setId)) {
        changes.splice(changes.indexOf(unneeded), 1)
        settle(unneeded, { ok: true, data: undefined })
      }
      resolve({ ok: true, data: undefined })
    } else {
      changes.push(change)
      waiters.set(change, [resolve])
    }
  })
  save()
  // While a retry is waiting, the change goes out with it.
  if (retryTimer === undefined) void drain()
  return done
}

/** Sends everything in the queue now; resolves to true once nothing is left, false when some of it has to wait. */
export async function sendChanges(): Promise<boolean> {
  if (load().length > 0) await drain()
  return load().length === 0
}

/** Changes to `logId`'s sets and notes that haven't reached the server yet. */
export function pendingChanges(logId: string): TrackerChange[] {
  return load().filter((change) => change.logId === logId)
}

/** `sets` as they look with `changes` applied; applying a change twice changes nothing. */
export function applyChanges(sets: WorkoutSet[], changes: TrackerChange[]): WorkoutSet[] {
  return changes.reduce((current, change) => {
    switch (change.kind) {
      case 'create': {
        if (current.some((s) => s.id === change.setId)) return current
        const numbers = current.filter((s) => s.exercise_id === change.exerciseId).map((s) => s.set_number)
        return [
          ...current,
          {
            id: change.setId,
            exercise_id: change.exerciseId,
            // The tracker looks up the user's own exercises by their id.
            exercise_name: getExercise(change.exerciseId, [])?.name ?? '',
            set_number: Math.max(0, ...numbers) + 1,
            is_completed: false,
            ...change.values,
          },
        ]
      }
      case 'update':
        return current.map((s) => (s.id === change.setId ? { ...s, ...change.patch } : s))
      case 'delete':
        return current.filter((s) => s.id !== change.setId)
      case 'note':
        return current
    }
  }, sets)
}

/** `notes` (by exercise id) as they look with `changes` applied. */
export function applyNoteChanges(notes: Record<string, string>, changes: TrackerChange[]): Record<string, string> {
  const written = changes.filter((change) => change.kind === 'note')
  return { ...notes, ...Object.fromEntries(written.map((change) => [change.exerciseId, change.note])) }
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Reports changes the server turned down, e.g. a set that was deleted on another device. */
export function onRejected(listener: (message: string) => void): () => void {
  errorListeners.add(listener)
  return () => {
    errorListeners.delete(listener)
  }
}

export const pendingCount = () => queue?.length ?? 0
export const isOffline = () => offline
