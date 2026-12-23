'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { EmptyState } from '@/components/ui/Card'
import { Page } from '@/components/ui/Page'
import { buttonStyles } from '@/components/ui/styles'

export default function ErrorPage({
  error,
  unstable_retry: retry,
}: {
  error: Error & { digest?: string }
  /** Loads the page again from the server; `reset` would only redraw the failed one. */
  unstable_retry: () => void
}) {
  // A link to the page already open wouldn't clear the error, so the dashboard only offers "Try again".
  const onDashboard = usePathname() === '/dashboard'

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <Page className="flex min-h-[70vh] flex-col justify-center">
      <EmptyState
        icon={<AlertTriangle size={36} className="text-primary" />}
        title="Something went wrong"
        description="We couldn’t load this page. Check your connection and try again."
      >
        {!onDashboard && (
          <Link href="/dashboard" className={`${buttonStyles.secondary} text-xs`}>
            Go to dashboard
          </Link>
        )}
        <button type="button" onClick={retry} className={`${buttonStyles.soft} text-xs`}>
          <RotateCcw size={14} /> Try again
        </button>
      </EmptyState>
    </Page>
  )
}
