'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { NotebookPen } from 'lucide-react'
import { buttonStyles, inputStyles } from '@/components/ui/styles'
import { formatDate } from '@/lib/date'
import { MAX_NOTE_LENGTH } from '@/lib/notes'
import type { PreviousNote } from '@/lib/types'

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

/**
 * Writes the journal note of an exercise or the whole workout. What's being typed is also saved when the page is
 * hidden or left, since the phone may close the app in the background.
 */
export function NoteBox({
  label,
  note,
  onSave,
}: {
  /** What the note is about, for screen readers. */
  label: string
  note: string
  /** Resolves to an error message if the note was turned down, which without a connection can take a while. */
  onSave: (note: string) => Promise<string | null>
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  /** The note from before editing, to go back to on Cancel. */
  const original = useRef('')
  const errorId = useId()

  function open() {
    original.current = note
    setDraft(note)
  }

  async function save(text: string) {
    setError(null)
    setDraft(null)
    if (text === note) return
    const problem = await onSave(text)
    if (problem === null) return
    // Back to the text, so it isn't lost.
    setDraft((current) => current ?? text)
    setError(problem)
  }

  const saveTyping = useRef(() => {})
  useEffect(() => {
    saveTyping.current = () => {
      const text = draft?.trim()
      if (text !== undefined && text !== note) void onSave(text)
    }
  })
  useEffect(() => {
    const onHide = () => saveTyping.current()
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') onHide()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', onHide)
      onHide()
    }
  }, [])

  if (draft !== null) {
    return (
      <div className="space-y-2">
        <textarea
          autoFocus
          rows={3}
          value={draft}
          maxLength={MAX_NOTE_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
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
          <button type="button" onClick={() => void save(original.current)} className={buttonStyles.chip}>
            Cancel
          </button>
          <button type="button" onClick={() => void save(draft.trim())} className={buttonStyles.chip}>
            Save note
          </button>
        </div>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={open}
      aria-label={note ? `Edit note for ${label}: ${note}` : `Add a note for ${label}`}
      className="press flex w-full items-start gap-2 rounded-xl px-2 py-1.5 text-left text-xs text-muted hover:text-white [--press-scale:0.98]"
    >
      <NotebookPen size={14} className="mt-0.5 shrink-0" />
      <span className={`min-w-0 whitespace-pre-wrap break-words ${note ? 'text-foreground/80' : 'font-bold'}`}>
        {note || 'Add a note'}
      </span>
    </button>
  )
}
