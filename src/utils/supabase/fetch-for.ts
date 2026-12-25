const AUTH_URL = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/`

/**
 * `fetch` for a Supabase client on our server, which makes its calls for the visitor with these request headers. Supabase
 * Auth counts its limits per IP address, so it's told the visitor's. It only believes that from a secret key
 * (`sb_secret_…`), and once IP address forwarding is on in Supabase (Authentication → Rate Limits).
 */
export function fetchFor(visitor: Headers): typeof fetch {
  return async (input, init) => {
    const ip = visitor.get('x-forwarded-for')
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    // Only for Auth: on the database, a secret key would skip row-level security.
    if (!ip || !key?.startsWith('sb_secret_') || !String(input).startsWith(AUTH_URL)) return fetch(input, init)

    const headers = new Headers(init?.headers)
    headers.set('apikey', key)
    headers.set('sb-forwarded-for', ip)
    // Until someone is signed in this repeats the key; after that it's their own token, which has to stay.
    if (headers.get('authorization') === `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`) {
      headers.set('authorization', `Bearer ${key}`)
    }
    const response = await fetch(input, { ...init, headers })
    // Supabase doesn't know the key, because it was deleted for example. That shouldn't keep everyone from signing in.
    return response.status === 401 ? fetch(input, init) : response
  }
}
