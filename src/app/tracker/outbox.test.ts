import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { WorkoutSet } from '@/lib/types'
import { applyChanges, applyNoteChanges, enqueue, isOffline, pendingChanges, sendChanges, type SetChange, type TrackerChange } from './outbox'
import { saveNote, updateSet } from './server'

vi.mock('./server', () => ({ addSet: vi.fn(), updateSet: vi.fn(), removeSet: vi.fn(), saveNote: vi.fn() }))

const bench: WorkoutSet = {
  id: 'set-1',
  exercise_id: 'ex-001',
  exercise_name: 'Bench Press',
  set_number: 1,
  actual_reps: 10,
  actual_weight: 60,
  is_completed: true,
}

const create: SetChange = {
  kind: 'create',
  logId: 'log-1',
  setId: 'set-2',
  exerciseId: 'ex-001',
  values: { actual_reps: 8, actual_weight: 62.5 },
}

describe('applyChanges', () => {
  it('adds a created set after the last one of its exercise', () => {
    const [, added] = applyChanges([bench], [create])
    expect(added).toMatchObject({ id: 'set-2', set_number: 2, actual_reps: 8, actual_weight: 62.5, is_completed: false })
    expect(added.exercise_name).not.toBe('')
  })

  it('patches and deletes sets', () => {
    expect(applyChanges([bench], [{ kind: 'update', logId: 'log-1', setId: 'set-1', patch: { actual_reps: 12 } }])).toEqual([
      { ...bench, actual_reps: 12 },
    ])
    expect(applyChanges([bench], [{ kind: 'delete', logId: 'log-1', setId: 'set-1' }])).toEqual([])
  })

  it('leaves other sets alone', () => {
    expect(applyChanges([bench], [{ kind: 'update', logId: 'log-1', setId: 'set-9', patch: { actual_reps: 12 } }])).toEqual([
      bench,
    ])
  })

  it('changes nothing more when applied twice', () => {
    const changes: SetChange[] = [create, { kind: 'update', logId: 'log-1', setId: 'set-2', patch: { is_completed: true } }]
    const once = applyChanges([bench], changes)
    expect(applyChanges(once, changes)).toEqual(once)
  })
})

describe('the queue', () => {
  const note = (exerciseId: string, text: string): TrackerChange => ({ kind: 'note', logId: 'log-1', exerciseId, note: text })
  const stored = new Map<string, string>()

  beforeEach(() => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
      removeItem: (key: string) => void stored.delete(key),
    })
    vi.stubGlobal('window', { addEventListener: vi.fn() })
    vi.stubGlobal('document', { addEventListener: vi.fn() })
  })

  it('shows unsent notes over the saved ones, without touching sets', () => {
    expect(applyNoteChanges({ a: 'old', b: 'kept' }, [create, note('a', 'new')])).toEqual({ a: 'new', b: 'kept' })
    expect(applyChanges([bench], [note('ex-001', 'new')])).toEqual([bench])
  })

  it('keeps only the latest text on the phone while offline, and sends it once back online', async () => {
    const send = vi.mocked(saveNote).mockRejectedValue(new Error('offline'))
    const first = enqueue(note('ex-001', 'first'))
    expect(await sendChanges()).toBe(false)
    const second = enqueue(note('ex-001', 'second'))
    void enqueue(note('', 'whole workout'))
    expect(pendingChanges('log-1')).toEqual([note('ex-001', 'second'), note('', 'whole workout')])
    expect(JSON.parse(stored.get('ironza:set-changes')!)).toHaveLength(2)

    send.mockReset().mockResolvedValue({ ok: true, data: undefined })
    expect(await sendChanges()).toBe(true)
    expect(send.mock.calls).toEqual([
      ['log-1', 'ex-001', 'second'],
      ['log-1', '', 'whole workout'],
    ])
    expect((await first).ok && (await second).ok).toBe(true)
    expect(JSON.parse(stored.get('ironza:set-changes')!)).toEqual([])
  })

  it('keeps a change while the database is down, and drops one it turns down', async () => {
    const send = vi.mocked(updateSet).mockResolvedValue({ ok: false, error: 'Could not save the set.', temporary: true })
    const change: SetChange = { kind: 'update', logId: 'log-1', setId: 'set-1', patch: { actual_reps: 12 } }
    const saved = enqueue(change)
    expect(await sendChanges()).toBe(false)
    expect(pendingChanges('log-1')).toEqual([change])
    expect(isOffline()).toBe(true)

    send.mockResolvedValue({ ok: false, error: 'This set no longer exists.' })
    expect(await sendChanges()).toBe(true)
    expect(await saved).toEqual({ ok: false, error: 'This set no longer exists.' })
    expect(isOffline()).toBe(false)
  })
})
