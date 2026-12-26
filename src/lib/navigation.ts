/** Sections (with their sub-pages) that belong to a tab without being under its path. */
const TAB_ALIASES: Record<string, string> = {
  '/exercises': '/profile',
  '/progress': '/profile',
  '/settings': '/profile',
  '/password': '/profile',
  '/workouts': '/profile',
}

export function tabPath(pathname: string): string {
  const section = `/${pathname.split('/')[1] ?? ''}`
  return TAB_ALIASES[section] ?? pathname
}

/** How deep a page sits in its tab: /profile is 1, /progress is 2, /progress/ex-001 is 3. */
function depth(pathname: string): number {
  const segments = pathname.split('/').filter(Boolean).length
  return tabPath(pathname) === pathname ? segments : segments + 1
}

/** How one page follows another: sideways to another tab, or deeper into (or back up) the same one. */
export function pageDirection(from: string, to: string): 'tab' | 'forward' | 'back' {
  if (tabPath(from).split('/')[1] !== tabPath(to).split('/')[1]) return 'tab'
  const change = depth(to) - depth(from)
  return change > 0 ? 'forward' : change < 0 ? 'back' : 'tab'
}

/** Pages without the bottom navigation: they also open for someone who isn't signed in. */
const PAGES_WITHOUT_NAV = ['/login', '/welcome', '/privacy', '/terms', '/licences']

export function hasBottomNav(pathname: string): boolean {
  return !PAGES_WITHOUT_NAV.includes(pathname)
}
