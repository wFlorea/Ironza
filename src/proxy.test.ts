import { readdirSync } from 'node:fs'
import { unstable_doesMiddlewareMatch as isChecked } from 'next/experimental/testing/server'
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://test.supabase.co')
vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'public')
const { config, proxy } = await import('./proxy')

const SESSION_COOKIE = 'sb-test-auth-token'
/** A session that has to be refreshed first, which is when Supabase gets asked about it. */
const oldSession = JSON.stringify({
  access_token: 'old.access.token',
  refresh_token: 'refresh',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: 1,
  user: { id: 'user-1' },
})

const open = (path: string, init: { method?: string; session?: string } = {}) => {
  const request = new NextRequest(`https://ironza.test${path}`, { method: init.method })
  if (init.session !== undefined) request.cookies.set(SESSION_COOKIE, init.session)
  return proxy(request)
}
const answer = (status: number, code: string) =>
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ code, error_code: code, msg: code }, { status })))

describe('proxy', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('sends signed-out visitors to the welcome page', async () => {
    const response = await open('/food')
    expect(response.headers.get('location')).toBe('https://ironza.test/welcome')
  })

  it('signs out when Supabase turns the session down', async () => {
    answer(400, 'refresh_token_not_found')
    const response = await open('/food', { session: oldSession })
    expect(response.headers.get('location')).toBe('https://ironza.test/welcome')
    expect(response.cookies.get(SESSION_COOKIE)?.value).toBe('')
  })

  describe('while Supabase is too busy to check the session', () => {
    beforeEach(() => answer(429, 'over_request_rate_limit'))

    it('asks to try again, and keeps the session', async () => {
      const response = await open('/food', { session: oldSession })
      expect(response.status).toBe(503)
      expect(response.headers.get('x-middleware-rewrite')).toBe('https://ironza.test/busy')
      expect(response.headers.get('set-cookie')).toBeNull()
    })

    it.each([
      ['POST', '/food'],
      ['GET', '/api/account/export'],
    ])('fails a call (%s %s), which has no page to show', async (method, path) => {
      const response = await open(path, { method, session: oldSession })
      expect(response.status).toBe(503)
      expect(response.headers.has('x-middleware-rewrite')).toBe(false)
      expect(response.headers.get('set-cookie')).toBeNull()
    })

    it.each(['/login', '/privacy', '/auth/confirm'])('still opens %s, and keeps the session', async (path) => {
      const response = await open(path, { session: oldSession })
      expect(response.headers.get('x-middleware-next')).toBe('1')
      expect(response.headers.get('set-cookie')).toBeNull()
    })
  })
})

describe('the addresses it checks', () => {
  it('are the pages and the api', () => {
    for (const url of ['/', '/food', '/exercises', '/api/account/export']) expect(isChecked({ config, url }), url).toBe(true)
  })

  it('are not the files in public, which everyone can get', () => {
    const files = readdirSync('public', { recursive: true, withFileTypes: true }).filter((file) => file.isFile())
    const urls = files.map((file) => `${file.parentPath.replace(/^public/, '')}/${file.name}`)
    expect(urls).toContain('/sw.js')
    expect(urls.filter((url) => isChecked({ config, url }))).toEqual([])
  })
})
