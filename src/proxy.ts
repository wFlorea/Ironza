import { createServerClient } from '@supabase/ssr'
import type { AuthError } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'
import { WELCOME_SEEN_COOKIE } from '@/lib/welcome'
import { fetchFor } from '@/utils/supabase/fetch-for'

/** Pages that work without an account; everything else needs a session. */
const PUBLIC_PATHS = ['/login', '/welcome']
/** Email links, which sign the visitor in themselves: open to everyone, signed in or not. */
const LINK_PATHS = ['/auth']
/** The legal pages: open to everyone too, including from an app that's signed in. */
const LEGAL_PATHS = ['/privacy', '/terms', '/licences']

const isUnder = (paths: string[], pathname: string) =>
  paths.some((path) => pathname === path || pathname.startsWith(`${path}/`))

function redirectTo(request: NextRequest, pathname: string, from: NextResponse) {
  const url = request.nextUrl.clone()
  url.pathname = pathname
  url.search = ''
  const response = NextResponse.redirect(url)
  // Keep any refreshed session cookies.
  from.cookies.getAll().forEach((cookie) => response.cookies.set(cookie))
  return response
}

/** Whether Supabase was too busy or couldn't be reached, rather than turning the session down. */
function couldNotCheck({ status }: AuthError): boolean {
  return !status || status === 429 || status >= 500
}

/** The answer while a session can't be checked: a page that says so, or a failed call for anything else. */
function tryAgain(request: NextRequest) {
  const isPage = request.method === 'GET' && !isUnder(['/api'], request.nextUrl.pathname)
  const init = { status: 503 }
  return isPage ? NextResponse.rewrite(new URL('/busy', request.url), init) : new NextResponse(null, init)
}

/** Refreshes the Supabase session on every request and keeps signed-out visitors on /welcome (first visit) or /login. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { fetch: fetchFor(request.headers) },
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  // Verifies the token locally with the project's public keys, without a network call per request.
  const { data, error } = await supabase.auth.getClaims()
  const signedIn = Boolean(data?.claims?.sub)
  const { pathname } = request.nextUrl
  const isPublic = isUnder(PUBLIC_PATHS, pathname)
  const isForEveryone = isUnder(LINK_PATHS, pathname) || isUnder(LEGAL_PATHS, pathname)

  // The session can still be good, but `response` may delete its cookies by now: these answers leave them alone.
  if (error && couldNotCheck(error)) return isPublic || isForEveryone ? NextResponse.next({ request }) : tryAgain(request)
  if (isForEveryone) return response

  if (!signedIn && !isPublic) {
    const seenWelcome = request.cookies.has(WELCOME_SEEN_COOKIE)
    return redirectTo(request, seenWelcome ? '/login' : '/welcome', response)
  }
  // Not when they send its form: a redirect can't answer that, and signing in again works.
  if (signedIn && isPublic && request.method !== 'POST') return redirectTo(request, '/dashboard', response)
  return response
}

export const config = {
  matcher: [
    // Everything except Next.js internals, static files (icons, images, videos, the web manifest, robots.txt, the sitemap,
    // the service worker) and the crons, which check their own secret.
    '/((?!_next/static|_next/image|api/cron/|favicon.ico|manifest.webmanifest|robots.txt|sitemap.xml|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4)$).*)',
  ],
}
