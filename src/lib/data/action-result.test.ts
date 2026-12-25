import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dbFail } from './action-result'

const failure = (code?: string) => dbFail('test', { message: 'secret detail', code }, 'Could not save.')

describe('dbFail', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('logs the reason and only answers with the message', () => {
    expect(failure('23505')).toEqual({ ok: false, error: 'Could not save.' })
    expect(console.error).toHaveBeenCalledWith('test:', 'secret detail')
  })

  it.each([undefined, '', 'PGRST002', 'PGRST303', '08006', '40001', '53300', '57014', '55P03', '25006'])(
    'marks %j as something that can work later',
    (code) => {
      expect(failure(code)).toMatchObject({ temporary: true })
    }
  )

  it.each(['PGRST116', 'PGRST204', '22001', '23503', '23514', '25001', '42501'])('marks %j as final', (code) => {
    expect(failure(code)).not.toHaveProperty('temporary')
  })
})
