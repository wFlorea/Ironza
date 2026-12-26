'use client'

import { useState, useTransition } from 'react'
import { MusclePicker } from '@/components/MusclePicker'
import { Field } from '@/components/ui/AmountField'
import { Alert, Card } from '@/components/ui/Card'
import { buttonStyles, inputStyles } from '@/components/ui/styles'
import { attempt } from '@/lib/attempt'
import { MAX_EXERCISE_DESCRIPTION_LENGTH, MAX_EXERCISE_NAME_LENGTH } from '@/lib/custom-exercises'
import type { ActionResult, ExerciseSuggestion } from '@/lib/types'
import { acceptExercise, declineExercise } from './actions'

export function SuggestionsClient({ suggestions }: { suggestions: ExerciseSuggestion[] }) {
  if (suggestions.length === 0) {
    return (
      <Card>
        <p className="text-center text-sm text-muted">Nothing to check right now.</p>
      </Card>
    )
  }
  return (
    <div className="space-y-4">
      {suggestions.map((suggestion) => (
        <SuggestionCard key={suggestion.id} suggestion={suggestion} />
      ))}
    </div>
  )
}

function SuggestionCard({ suggestion }: { suggestion: ExerciseSuggestion }) {
  const [name, setName] = useState(suggestion.name)
  const [group, setGroup] = useState(suggestion.muscle_group)
  const [description, setDescription] = useState(suggestion.description)
  const [confirmingDecline, setConfirmingDecline] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function run(action: Promise<ActionResult>) {
    setError(null)
    startTransition(async () => {
      const result = await attempt(action)
      if (!result.ok) setError(result.error)
    })
  }

  function decline() {
    // It can't be undone, so the first tap only asks.
    if (!confirmingDecline) return setConfirmingDecline(true)
    run(declineExercise(suggestion.id))
  }

  return (
    <Card className="space-y-4">
      <Field label="Name">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={MAX_EXERCISE_NAME_LENGTH}
          autoComplete="off"
          className={inputStyles}
        />
      </Field>
      <MusclePicker group={group} onPick={setGroup} />
      <Field label="How it's done (optional)">
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={MAX_EXERCISE_DESCRIPTION_LENGTH}
          className={`${inputStyles} resize-none`}
        />
      </Field>

      {error && <Alert>{error}</Alert>}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={decline}
          onBlur={() => setConfirmingDecline(false)}
          disabled={pending}
          className={`${buttonStyles.secondary} text-sm`}
        >
          {confirmingDecline ? 'Tap again to turn down' : 'Turn down'}
        </button>
        <button
          type="button"
          onClick={() => run(acceptExercise(suggestion.id, { name, muscle_group: group, description }))}
          disabled={pending}
          className={`${buttonStyles.primary} text-sm`}
        >
          Accept
        </button>
      </div>
    </Card>
  )
}
