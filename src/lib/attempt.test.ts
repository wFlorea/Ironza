import { redirect } from 'next/navigation'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { attempt } from './attempt'
import type { ActionResult } from './types'

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  unstable_isUnrecognizedActionError: (error: unknown) => error instanceof Error && error.name === 'Unrecognized',
}))

const answer = (result: ActionResult<number>) => Promise.resolve(result)
/** An action that ends by going to another page. */
const leaving = async (): Promise<ActionResult> => redirect('/login')

describe('attempt', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('passes on what the action answers', async () => {
    expect(await attempt(answer({ ok: true, data: 1 }))).toEqual({ ok: true, data: 1 })
    expect(await attempt(answer({ ok: false, error: 'Too heavy.' }))).toEqual({ ok: false, error: 'Too heavy.' })
  })

  it('turns a call without a connection into an error to show', async () => {
    const onLeave = vi.fn()
    expect(await attempt(Promise.reject(new TypeError('Failed to fetch')), onLeave)).toEqual({
      ok: false,
      error: 'Could not reach the server. Check your connection and try again.',
    })
    expect(onLeave).not.toHaveBeenCalled()
  })

  it('doesn’t blame the connection when the server answered with something else', async () => {
    const result = await attempt(Promise.reject(new Error('An unexpected response was received from the server.')))
    expect(result).toEqual({ ok: false, error: expect.stringContaining('Something went wrong.') })
  })

  it('lets the page go where the action sends it', async () => {
    const onLeave = vi.fn()
    await expect(attempt(leaving(), onLeave)).rejects.toThrow('NEXT_REDIRECT')
    expect(onLeave).toHaveBeenCalledOnce()
  })

  it('lets a page older than the server reload, which isn’t leaving', async () => {
    const onLeave = vi.fn()
    const outdated = Object.assign(new Error('not found'), { name: 'Unrecognized' })
    await expect(attempt(Promise.reject(outdated), onLeave)).rejects.toBe(outdated)
    expect(onLeave).not.toHaveBeenCalled()
  })
})
