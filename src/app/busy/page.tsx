import Link from 'next/link'
import { Hourglass, RotateCcw } from 'lucide-react'
import { EmptyState } from '@/components/ui/Card'
import { Page } from '@/components/ui/Page'
import { buttonStyles } from '@/components/ui/styles'

export const metadata = { title: 'Try again' }

/** Takes the place of any page while Supabase can't check who is signed in (see `src/proxy.ts`). */
export default function BusyPage() {
  return (
    <Page className="flex min-h-[70vh] flex-col justify-center">
      <EmptyState
        icon={<Hourglass size={36} className="text-primary" />}
        title="Ironza is busy"
        description={
          <>
            We couldn’t check your sign-in just now, so please try again in a minute. If it keeps happening,{' '}
            <Link href="/login" className="font-semibold text-primary hover:underline">
              sign in again
            </Link>
            .
          </>
        }
      >
        {/* An empty address loads the one in the address bar, which is still the page that was asked for. */}
        <a href="" className={`${buttonStyles.soft} text-xs`}>
          <RotateCcw size={14} /> Try again
        </a>
      </EmptyState>
    </Page>
  )
}
