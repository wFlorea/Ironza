import { MUSCLE_GROUPS, MUSCLE_GROUP_LABELS } from '@/lib/exercises-data'
import type { MuscleGroup } from '@/lib/types'
import { pillStyles } from './ui/styles'

/** The muscle groups to pick one from, for an exercise someone adds. */
export function MusclePicker({ group, onPick }: { group: MuscleGroup | null; onPick: (group: MuscleGroup) => void }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-muted">Muscle it trains most</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Muscle it trains most">
        {MUSCLE_GROUPS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onPick(option)}
            aria-pressed={group === option}
            className={pillStyles(group === option)}
          >
            {MUSCLE_GROUP_LABELS[option]}
          </button>
        ))}
      </div>
    </div>
  )
}
