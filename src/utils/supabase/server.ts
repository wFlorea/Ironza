import { createServerClient } from '@supabase/ssr'
import { cookies, headers } from 'next/headers'
import { fetchFor } from './fetch-for'

export async function createClient() {
  const [cookieStore, visitor] = await Promise.all([cookies(), headers()])

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { fetch: fetchFor(visitor) },
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch {
            // Server Components can't set cookies; src/proxy.ts refreshes the session instead.
          }
        },
      },
    }
  )
}
