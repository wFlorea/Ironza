import { Check, Loader2 } from 'lucide-react'
import { WORKOUT_SPLIT_OPTIONS } from '@/lib/splits'
import type { SplitType, WorkoutSplit } from '@/lib/types'

/** The workout types, to pick one. */
export function SplitGrid({
  onPick,
  opening = null,
  selected,
  without,
}: {
  onPick: (split: WorkoutSplit) => void
  /** The type that was just picked, while it opens; no other can be picked meanwhile. */
  opening?: WorkoutSplit | null
  /** The type it is now, when this changes it. */
  selected?: SplitType
  /** A type to leave out, because it has a button of its own. */
  without?: SplitType
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {WORKOUT_SPLIT_OPTIONS.filter((option) => option.id !== without).map((option) => (
        <button
          key={option.id}
          type="button"
          onClick={() => onPick(option.id)}
          disabled={opening !== null}
          aria-pressed={selected && option.id === selected}
          className={`flex items-center gap-2 rounded-xl border bg-sunken p-3 text-left text-xs font-bold text-foreground/90 transition-colors hover:border-primary disabled:opacity-60 ${
            option.id === selected ? 'border-primary' : 'border-border'
          }`}
        >
          <span className="text-lg" aria-hidden>
            {option.emoji}
          </span>
          <span className="flex-1">{option.name}</span>
          {option.id === opening && <Loader2 size={14} className="animate-spin text-primary" />}
          {option.id === selected && <Check size={14} className="text-primary" />}
        </button>
      ))}
    </div>
  )
}
