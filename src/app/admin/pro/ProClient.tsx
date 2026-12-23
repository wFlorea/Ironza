'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { Field } from '@/components/ui/AmountField'
import { Alert, Card, cardStyles } from '@/components/ui/Card'
import { SubmitButton } from '@/components/ui/SubmitButton'
import { buttonStyles, inputStyles } from '@/components/ui/styles'
import type { ActionResult, ProMember } from '@/lib/types'
import { givePro, removePro } from './actions'

const UNREACHABLE = "Couldn't reach the server. Check your connection and try again."

export function ProClient({ members }: { members: ProMember[] }) {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)
  const [giving, startGiving] = useTransition()
  const [removing, startRemoving] = useTransition()

  async function run(action: () => Promise<ActionResult>, done: string): Promise<boolean> {
    setMessage(null)
    try {
      const result = await action()
      setMessage(result.ok ? { tone: 'success', text: done } : { tone: 'error', text: result.error })
      return result.ok
    } catch {
      setMessage({ tone: 'error', text: UNREACHABLE })
      return false
    }
  }

  function give(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    startGiving(async () => {
      if (await run(() => givePro(email), `${email.trim()} has Pro now.`)) setEmail('')
    })
  }

  return (
    <div className="space-y-4">
      <Card>
        <form onSubmit={give} className="space-y-3">
          <Field label="Email of their account">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="off"
              placeholder="name@example.com"
              className={inputStyles}
            />
          </Field>
          <SubmitButton pending={giving} pendingLabel="Giving Pro…">
            Give Pro
          </SubmitButton>
        </form>
      </Card>

      {message && <Alert tone={message.tone}>{message.text}</Alert>}

      {members.length === 0 ? (
        <Card>
          <p className="text-center text-sm text-muted">Nobody has Pro yet.</p>
        </Card>
      ) : (
        <ul className={`${cardStyles} divide-y divide-white/5`}>
          {members.map((member) => (
            <li key={member.userId} className="flex items-center gap-3 p-4">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{member.email}</span>
                <span className="text-xs text-muted">
                  Since {new Date(member.since).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}
                </span>
              </span>
              <button
                type="button"
                disabled={removing}
                aria-label={`Remove Pro from ${member.email}`}
                onClick={() =>
                  startRemoving(async () => {
                    await run(() => removePro(member.userId), `${member.email} no longer has Pro.`)
                  })
                }
                className={buttonStyles.chip}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
