import { describe, expect, it, vi } from 'vitest'
import { allRows } from './all-rows'

const table = Array.from({ length: 2300 }, (_, i) => i)
const page = (from: number, to: number) => Promise.resolve({ data: table.slice(from, to + 1), error: null })

describe('allRows', () => {
  it('goes on until the last page', async () => {
    const query = vi.fn(page)
    expect((await allRows(query)).data).toEqual(table)
    expect(query.mock.calls).toEqual([[0, 999], [1000, 1999], [2000, 2999]])
  })

  it('gives up on an error, rather than answer with part of the rows', async () => {
    const error = { message: 'timeout', code: '57014' }
    const query = (from: number, to: number) => (from === 0 ? page(from, to) : Promise.resolve({ data: null, error }))
    expect(await allRows(query)).toEqual({ data: null, error })
  })
})
