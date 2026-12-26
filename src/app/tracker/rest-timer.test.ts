import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const stored = new Map<string, string>()
const vibrate = vi.fn()

/** The timer as it is when the app opens: nothing kept but what's in localStorage. */
async function openApp() {
  vi.resetModules()
  const timer = await import('./rest-timer')
  const onChange = vi.fn()
  timer.subscribe(onChange)
  return { ...timer, onChange }
}

beforeEach(() => {
  stored.clear()
  vibrate.mockClear()
  vi.useFakeTimers({ now: new Date('2026-12-26T18:00:00Z') })
  vi.stubGlobal('window', {})
  vi.stubGlobal('navigator', { vibrate })
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  })
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the rest timer', () => {
  it('counts down and buzzes at the end', async () => {
    const { startRest, currentRest, onChange } = await openApp()
    startRest(90)
    expect(currentRest()).toEqual({ secondsLeft: 90, total: 90 })

    vi.advanceTimersByTime(30_000)
    expect(currentRest()).toEqual({ secondsLeft: 60, total: 90 })
    expect(vibrate).not.toHaveBeenCalled()

    onChange.mockClear()
    vi.advanceTimersByTime(60_000)
    expect(currentRest()).toBeNull()
    expect(onChange).toHaveBeenCalled()
    expect(vibrate).toHaveBeenCalledOnce()
  })

  it('starts over with the next set, and can be made longer or skipped', async () => {
    const { startRest, addRest, stopRest, currentRest } = await openApp()
    startRest(90)
    vi.advanceTimersByTime(50_000)
    startRest(90)
    addRest(30)
    expect(currentRest()).toEqual({ secondsLeft: 120, total: 120 })

    stopRest()
    expect(currentRest()).toBeNull()
    vi.advanceTimersByTime(200_000)
    expect(vibrate).not.toHaveBeenCalled()

    addRest(30)
    expect(currentRest()).toBeNull()
  })

  it('goes on after the app was reloaded', async () => {
    const before = await openApp()
    before.startRest(90)
    vi.clearAllTimers()
    vi.advanceTimersByTime(40_000)

    const { currentRest } = await openApp()
    expect(currentRest()).toEqual({ secondsLeft: 50, total: 90 })
    vi.advanceTimersByTime(50_000)
    expect(currentRest()).toBeNull()
    expect(stored.size).toBe(0)
  })

  it('drops a rest that ended while the app was closed, without buzzing', async () => {
    const before = await openApp()
    before.startRest(90)
    vi.clearAllTimers()
    vi.advanceTimersByTime(3_600_000)

    const { currentRest } = await openApp()
    vi.advanceTimersByTime(1_000)
    expect(currentRest()).toBeNull()
    expect(vibrate).not.toHaveBeenCalled()
    expect(stored.size).toBe(0)
  })

  it.each(['not json', '[]', '{"endsAt":"soon","total":90}', '{"endsAt":99999999999999,"total":90}'])(
    'ignores %s in storage',
    async (value) => {
      stored.set('ironza:rest-timer', value)
      expect((await openApp()).currentRest()).toBeNull()
    }
  )
})
