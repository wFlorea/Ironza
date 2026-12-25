import { beforeEach, describe, expect, it, vi } from 'vitest'

const URL = 'https://test.supabase.co'
const SIGN_IN = `${URL}/auth/v1/token?grant_type=password`
const visitor = new Headers({ 'x-forwarded-for': '203.0.113.7' })
const sent = { method: 'POST', body: '{}', headers: { apikey: 'public', Authorization: 'Bearer public' } }

const send = vi.fn<typeof fetch>()
/** The headers of each request that went out. */
const headersSent = () => send.mock.calls.map(([, init]) => Object.fromEntries(new Headers(init?.headers)))

async function fetchFor(from: Headers) {
  return (await import('./fetch-for')).fetchFor(from)
}

describe('fetchFor', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', URL)
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'public')
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'sb_secret_test')
    vi.stubGlobal('fetch', send)
    send.mockReset().mockResolvedValue(new Response('{}'))
  })

  it('tells Supabase Auth who is signing in', async () => {
    await (await fetchFor(visitor))(SIGN_IN, sent)
    expect(headersSent()).toEqual([
      { apikey: 'sb_secret_test', authorization: 'Bearer sb_secret_test', 'sb-forwarded-for': '203.0.113.7' },
    ])
    expect(send.mock.calls[0]).toMatchObject([SIGN_IN, { method: 'POST', body: '{}' }])
  })

  it('keeps the token of someone who is signed in', async () => {
    await (await fetchFor(visitor))(`${URL}/auth/v1/user`, { headers: { apikey: 'public', Authorization: 'Bearer their-token' } })
    expect(headersSent()).toEqual([
      { apikey: 'sb_secret_test', authorization: 'Bearer their-token', 'sb-forwarded-for': '203.0.113.7' },
    ])
  })

  it('never uses the secret key on the database', async () => {
    const fetchForVisitor = await fetchFor(visitor)
    await fetchForVisitor(`${URL}/rest/v1/food_entries?select=*`, sent)
    await fetchForVisitor(`${URL}/storage/v1/object/product-photos`, sent)
    await fetchForVisitor('https://elsewhere.example/auth/v1/token', sent)
    expect(send.mock.calls.map(([, init]) => init)).toEqual([sent, sent, sent])
  })

  it.each([undefined, 'eyJhbGciOiJIUzI1NiJ9.old.key'])('changes nothing without a secret key (%s)', async (key) => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', key)
    await (await fetchFor(visitor))(SIGN_IN, sent)
    expect(send.mock.calls).toEqual([[SIGN_IN, sent]])
  })

  it('still signs in when Supabase doesn’t know the secret key', async () => {
    send.mockResolvedValueOnce(new Response('{"message":"Invalid API key"}', { status: 401 }))
    expect((await (await fetchFor(visitor))(SIGN_IN, sent)).status).toBe(200)
    expect(send.mock.calls[1]).toEqual([SIGN_IN, sent])
  })
})
