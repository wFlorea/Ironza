import { beforeEach, describe, expect, it, vi } from 'vitest'
import { updateSet as updateSetAction } from './actions'

vi.mock('./actions', () => ({
  startWorkout: vi.fn(),
  addSet: vi.fn(),
  addExerciseToWorkout: vi.fn(),
  updateSet: vi.fn(),
  removeSet: vi.fn(),
  syncWithPlan: vi.fn(),
  saveNote: vi.fn(),
  finishWorkout: vi.fn(),
}))
vi.mock('@/app/exercises/actions', () => ({ createExercise: vi.fn() }))
vi.mock('next/navigation', () => ({
  unstable_isUnrecognizedActionError: (error: unknown) => error instanceof Error && error.name === 'Unrecognized',
}))

const action = vi.mocked(updateSetAction)
const fetchMock = vi.fn()

describe('tracker calls', () => {
  beforeEach(() => {
    vi.resetModules()
    action.mockReset()
    fetchMock.mockReset().mockImplementation(async () => Response.json({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)
  })

  it('uses the route once the page is older than the server, without trying the action again', async () => {
    action.mockRejectedValue(Object.assign(new Error('not found'), { name: 'Unrecognized' }))
    const { isOutdated, updateSet } = await import('./server')
    expect(isOutdated()).toBe(false)
    expect(await updateSet('set-1', { is_completed: true })).toEqual({ ok: true })
    expect(await updateSet('set-1', { actual_reps: 8 })).toEqual({ ok: true })
    expect(isOutdated()).toBe(true)
    expect(action).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls.map(([url, init]) => [url, JSON.parse(init.body)])).toEqual([
      ['/api/tracker', { action: 'updateSet', args: ['set-1', { is_completed: true }] }],
      ['/api/tracker', { action: 'updateSet', args: ['set-1', { actual_reps: 8 }] }],
    ])
  })

  it('still fails without a connection, so the change waits on the phone', async () => {
    action.mockRejectedValue(new TypeError('Failed to fetch'))
    const { isOutdated, updateSet } = await import('./server')
    await expect(updateSet('set-1', { is_completed: true })).rejects.toThrow('Failed to fetch')
    expect(isOutdated()).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
