import { Check, Loader2 } from 'lucide-react'
import { WORKOUT_SPLIT_OPTIONS } from '@/lib/splits'
import type { SplitType, WorkoutSplit } from '@/lib/types'
import { SplitPicture } from './ui/MusclePicture'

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
          className={`flex items-center gap-2.5 rounded-xl border bg-sunken p-1.5 pr-3 text-left text-xs font-bold text-foreground/90 transition-colors hover:border-primary disabled:opacity-60 max-[359px]:gap-2 max-[359px]:pr-1 ${
            option.id === selected ? 'border-primary' : 'border-border'
          }`}
        >
          <SplitPicture split={option.id} className="h-12 w-12 rounded-lg max-[359px]:h-9 max-[359px]:w-9" />
          <span className="flex-1">{option.name}</span>
          {option.id === opening && <Loader2 size={14} className="animate-spin text-primary" />}
          {option.id === selected && <Check size={14} className="text-primary" />}
        </button>
      ))}
    </div>
  )
}
