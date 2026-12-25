'use client'

import { startTransition, useOptimistic, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CalendarDays, ClipboardList, Dumbbell, Home, User, Utensils } from 'lucide-react'
import { tabPath } from '@/lib/navigation'

const NAV_ITEMS = [
  { name: 'Home', href: '/dashboard', icon: Home },
  { name: 'Schedule', href: '/schedule', icon: CalendarDays },
  { name: 'Plan', href: '/plan', icon: ClipboardList },
  { name: 'Workout', href: '/tracker', icon: Dumbbell },
  { name: 'Food', href: '/food', icon: Utensils },
  { name: 'Profile', href: '/profile', icon: User },
]

export function BottomNav() {
  const pathname = usePathname()
  // A tapped tab lights up right away; once its page is on screen this follows the real path again.
  const [current, setCurrent] = useOptimistic(tabPath(pathname))
  // The tab the user tapped last; its icon jumps.
  const [tapped, setTapped] = useState<string | null>(null)
  if (['/login', '/welcome', '/privacy', '/terms', '/licences'].includes(pathname)) return null

  function onTap(href: string) {
    setTapped(href)
    startTransition(() => setCurrent(href))
  }

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-safe shadow-2xl backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-lg items-center justify-around">
        {NAV_ITEMS.map(({ name, href, icon: Icon }) => {
          const isActive = current === href || current.startsWith(`${href}/`)
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              onNavigate={() => onTap(href)}
              className={`press relative flex h-full w-full flex-col items-center justify-center gap-1 [--press-scale:0.85] ${
                isActive
                  ? 'font-bold text-primary before:absolute before:top-0 before:h-0.5 before:w-8 before:rounded-full before:bg-primary before:shadow-[0_0_12px_var(--color-primary)]'
                  : 'text-muted hover:text-white'
              }`}
            >
              <Icon size={20} strokeWidth={isActive ? 2.5 : 2} className={isActive && tapped === href ? 'animate-jump' : ''} />
              <span className="text-[10px] tracking-tight">{name}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
