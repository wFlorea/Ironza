'use client'

import { useEffect } from 'react'
import { refreshPage } from '@/app/actions'
import { todayIn } from '@/lib/date'

const CHECK_EVERY_MS = 10_000
/** The server's clock decides what today is, so this leaves it time to get past midnight too. */
const CLOCK_MARGIN_MS = 60_000

const currentDay = () =>
  todayIn(Intl.DateTimeFormat().resolvedOptions().timeZone, new Date(Date.now() - CLOCK_MARGIN_MS))

/**
 * Loads the open page again once a new day starts, so it doesn't go on logging food on the day before. Also checked
 * when the app comes back on screen, since phones stop its timers in the background.
 */
export function NewDay() {
  useEffect(() => {
    let day = currentDay()
    let refreshing = false

    async function check() {
      const today = currentDay()
      if (today === day || refreshing || document.visibilityState === 'hidden') return
      refreshing = true
      try {
        await refreshPage()
        day = today
      } catch (error) {
        // Without a connection the next check tries again. Signed out, or on a page older than the server, it would only
        // fail the same way every time.
        if (!(error instanceof TypeError)) day = today
      }
      refreshing = false
    }

    const timer = setInterval(check, CHECK_EVERY_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  return null
}
