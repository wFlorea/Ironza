'use client'

import { Component, createRef, startTransition, useOptimistic, type MouseEvent, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { BottomNav } from '@/components/BottomNav'
import { pageDirection } from '@/lib/navigation'

/**
 * The page on screen plus the bottom navigation. There's no loading.tsx on purpose: without one, the page being left
 * stays up until the next one is ready, and then fades into it.
 */
export function PageSwitch({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  // Goes back to false by itself once the next page is on screen.
  const [isOpening, setIsOpening] = useOptimistic(false)

  function onClick(event: MouseEvent) {
    // Next's <Link> cancels the browser's own navigation exactly when it opens the page itself.
    if (event.defaultPrevented && (event.target as Element).closest('a')) startTransition(() => setIsOpening(true))
  }

  return (
    <div onClick={onClick}>
      <main className="min-h-screen bg-background">
        <PageStage pathname={pathname}>{children}</PageStage>
      </main>
      <BottomNav />
      {isOpening && (
        <div
          role="progressbar"
          aria-label="Loading"
          className="animate-slow-page fixed inset-x-0 top-0 z-[200] h-1 bg-gradient-to-r from-transparent via-primary-solid to-transparent"
        />
      )}
    </div>
  )
}

interface StageProps {
  pathname: string
  children: ReactNode
}

interface LeavingPage {
  elements: Element[]
  scrollY: number
}

/**
 * Animates one page into the next (the motion lives in globals.css). The first page of a visit shows without it.
 * A class, because only getSnapshotBeforeUpdate() sees the old page before React takes it off the screen.
 */
class PageStage extends Component<StageProps> {
  private page = createRef<HTMLDivElement>()
  private leaving = createRef<HTMLDivElement>()

  getSnapshotBeforeUpdate(previous: StageProps): LeavingPage | null {
    if (previous.pathname === this.props.pathname) return null
    return { elements: [...this.page.current!.children], scrollY: window.scrollY }
  }

  componentDidUpdate(previous: StageProps, _state: unknown, old: LeavingPage | null) {
    if (!old) return
    this.page.current!.dataset.enter = pageDirection(previous.pathname, this.props.pathname)

    // React is done with the old page's elements, so they can go back on screen, scrolled as they were, to fade out.
    const page = document.createElement('div')
    page.dataset.leaving = ''
    page.style.top = `${-old.scrollY}px`
    page.append(...old.elements.filter((element) => !element.isConnected))
    page.addEventListener('animationend', () => page.remove())
    this.leaving.current!.replaceChildren(page)
  }

  render() {
    return (
      <>
        <div ref={this.page} className="overflow-x-clip">
          {this.props.children}
        </div>
        <div ref={this.leaving} inert />
      </>
    )
  }
}
