'use client'

import { useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import { Timer, X } from 'lucide-react'
import { addRest, currentRest, stopRest, subscribe } from '@/app/tracker/rest-timer'
import { formatClock } from '@/lib/format'
import { hasBottomNav } from '@/lib/navigation'

/** The rest countdown above the bottom navigation. On every page, so it stays in sight while logging food between sets. */
export function RestTimerBar() {
  const rest = useSyncExternalStore(subscribe, currentRest, () => null)
  const pathname = usePathname()
  if (!rest || !hasBottomNav(pathname)) return null

  return (
    <div
      // Pages leave room for it at the bottom (see globals.css).
      data-rest-timer
      className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-lg animate-float-in overflow-hidden rounded-2xl border border-primary/50 bg-sunken/95 shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center justify-between p-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/20 text-primary">
            <Timer size={22} className="animate-pulse" />
          </div>
          <div role="timer" aria-label="Rest time left">
            <span className="block text-[10px] font-black uppercase tracking-wider text-muted">Rest between sets</span>
            <span className="font-mono text-xl font-black text-white">{formatClock(rest.secondsLeft)}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => addRest(30)}
            className="press rounded-xl bg-surface px-2.5 py-1.5 text-xs font-bold text-white hover:bg-surface-hover [--press-scale:0.88]"
          >
            +30s
          </button>
          <button
            type="button"
            onClick={stopRest}
            aria-label="Skip rest"
            className="press flex h-8 w-8 items-center justify-center rounded-xl bg-surface text-foreground/60 hover:text-white [--press-scale:0.85]"
          >
            <X size={16} />
          </button>
        </div>
      </div>
      <div className="h-1 bg-surface">
        <div
          className="h-full bg-primary transition-[width] duration-1000 ease-linear"
          style={{ width: `${(rest.secondsLeft / rest.total) * 100}%` }}
        />
      </div>
    </div>
  )
}
