'use client'

import { useId, useState, useTransition } from 'react'
import { Loader2, NotebookPen } from 'lucide-react'
import { buttonStyles, inputStyles } from '@/components/ui/styles'
import { formatDate } from '@/lib/date'
import { MAX_NOTE_LENGTH } from '@/lib/notes'
import type { PreviousNote } from '@/lib/types'
import { saveNote } from './actions'

const OFFLINE_MESSAGE = 'Could not reach the server. Your note is still here; try again once you’re back online.'

/** The note from an earlier workout, shown before the exercise is done again. */
export function EarlierNote({ previous }: { previous: PreviousNote }) {
  return (
    <div className="rounded-xl border border-primary/30 bg-sunken p-3">
      <p className="text-[11px] font-bold text-primary">
        Your note from {formatDate(previous.date, { day: 'numeric', month: 'long' })}
      </p>
      <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground/80">{previous.note}</p>
    </div>
  )
}

/** Writes the journal note of an exercise or the whole workout. */
export function NoteBox({
  logId,
  exerciseId,
  label,
  initialNote,
}: {
  logId: string
  /** `WHOLE_WORKOUT` for the note about the workout itself. */
  exerciseId: string
  /** What the note is about, for screen readers and the placeholder. */
  label: string
  initialNote: string
}) {
  const [saved, setSaved] = useState(initialNote)
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startSaving] = useTransition()
  const errorId = useId()

  function close() {
    setDraft(null)
    setError(null)
  }

  function save() {
    const note = (draft ?? '').trim()
    if (note === saved) return close()
    setError(null)
    startSaving(async () => {
      try {
        const result = await saveNote(logId, exerciseId, note)
        if (!result.ok) return setError(result.error)
        setSaved(note)
        setDraft(null)
      } catch {
        setError(OFFLINE_MESSAGE)
      }
    })
  }

  if (draft !== null) {
    return (
      <div className="space-y-2">
        <textarea
          autoFocus
          rows={3}
          value={draft}
          maxLength={MAX_NOTE_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          disabled={isSaving}
          placeholder="What went well, what went wrong, what to try next time"
          aria-label={`Note for ${label}`}
          aria-invalid={error !== null}
          aria-describedby={error ? errorId : undefined}
          className={`${inputStyles} resize-none`}
        />
        {error && (
          <p id={errorId} role="alert" className="text-xs font-semibold text-error">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={close} disabled={isSaving} className={buttonStyles.chip}>
            Cancel
          </button>
          <button type="button" onClick={save} disabled={isSaving} className={buttonStyles.chip}>
            {isSaving && <Loader2 size={13} className="animate-spin" />} Save note
          </button>
        </div>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => setDraft(saved)}
      aria-label={saved ? `Edit note for ${label}: ${saved}` : `Add a note for ${label}`}
      className="press flex w-full items-start gap-2 rounded-xl px-2 py-1.5 text-left text-xs text-muted hover:text-white [--press-scale:0.98]"
    >
      <NotebookPen size={14} className="mt-0.5 shrink-0" />
      <span className={`min-w-0 whitespace-pre-wrap break-words ${saved ? 'text-foreground/80' : 'font-bold'}`}>
        {saved || 'Add a note'}
      </span>
    </button>
  )
}
