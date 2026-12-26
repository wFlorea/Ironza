'use client'

import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { logout } from '@/app/login/actions'
import { clearOutbox, sendChanges } from '@/app/tracker/outbox'
import { stopRest } from '@/app/tracker/rest-timer'
import { Alert } from '@/components/ui/Card'
import { SubmitButton } from '@/components/ui/SubmitButton'
import { buttonStyles } from '@/components/ui/styles'
import { attempt } from '@/lib/attempt'

const UNSENT_MESSAGE =
  'Some sets or notes are still waiting to be sent, and signing out deletes them. Try again once you’re back online, or tap Sign out again to leave without them.'

/** Signs out. Sets and notes still waiting on this device are sent first; the ones that can't be need a second tap. */
export function SignOutForm() {
  const [error, setError] = useState<string | null>(null)
  const [warned, setWarned] = useState(false)

  async function signOut() {
    setError(null)
    const sent = await sendChanges()
    if (!sent && !warned) {
      setWarned(true)
      return setError(UNSENT_MESSAGE)
    }
    const result = await attempt(logout(), () => {
      clearOutbox()
      stopRest()
    })
    if (!result.ok) setError(result.error)
  }

  return (
    <form action={signOut} className="space-y-3">
      {error && <Alert>{error}</Alert>}
      <SubmitButton className={buttonStyles.danger} pendingLabel="Signing out…">
        <LogOut size={20} /> Sign out
      </SubmitButton>
    </form>
  )
}
