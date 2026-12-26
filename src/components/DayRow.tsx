import { Fragment, type ReactNode } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { DragHandle, SortableItem, SortableList } from '@/components/ui/Sortable'
import { DAYS_OF_WEEK, formatDate } from '@/lib/date'
import { workoutIds } from '@/lib/schedule'
import { REST_DAY, getSplitOption } from '@/lib/splits'
import type { IsoDate, SplitType, WeeklyPlan } from '@/lib/types'

/** The seven days of a week, a `DayRow` each. The days stay where they are while the workouts on them are dragged up and down. */
export function WeekList({
  week,
  fixedDays = 0,
  onMove,
  children,
}: {
  week: WeeklyPlan
  /** How many days from Monday on keep the workout they have. */
  fixedDays?: number
  /** Gets the whole week, after a workout was dropped on another day. */
  onMove: (week: WeeklyPlan) => void
  /** Makes the `DayRow` of a day; the `id` belongs in it. */
  children: (split: SplitType, day: number, id?: string) => ReactNode
}) {
  const fixed = week.slice(0, fixedDays)
  const movable = week.slice(fixedDays)
  const ids = workoutIds(movable)
  const splitOf = (id: string) => movable[ids.indexOf(id)]
  // With the same on every day there's nothing to move.
  const canMove = new Set(movable).size > 1

  function handleReorder(movedIds: string[]) {
    const moved = movedIds.map(splitOf)
    // Two rest days can trade places, which changes nothing.
    if (moved.some((split, i) => split !== movable[i])) onMove([...fixed, ...moved])
  }

  return (
    <ul className="space-y-2">
      {fixed.map((split, day) => (
        <Fragment key={day}>{children(split, day)}</Fragment>
      ))}
      <SortableList
        ids={ids}
        itemName={(id) => getSplitOption(splitOf(id)).name}
        placeName={(index) => DAYS_OF_WEEK[fixedDays + index]}
        onReorder={handleReorder}
      >
        {movable.map((split, i) => (
          <Fragment key={ids[i]}>{children(split, fixedDays + i, canMove ? ids[i] : undefined)}</Fragment>
        ))}
      </SortableList>
    </ul>
  )
}

/** A day and its workout. The workout is a card that can be dragged to another day, opened, or tapped to go somewhere. */
export function DayRow({
  id,
  day,
  date,
  split,
  detail,
  isToday = false,
  isPast = false,
  isCustom = false,
  href,
  isOpen = false,
  onToggle,
  children,
}: {
  /** From `WeekList`. Without it the workout stays on its day. */
  id?: string
  /** 0 = Monday. */
  day: number
  date?: IsoDate
  split: SplitType
  /** The line under the workout's name. */
  detail?: string
  isToday?: boolean
  isPast?: boolean
  /** Planned for just this date, instead of what the repeating week says. */
  isCustom?: boolean
  /** Where a tap goes. */
  href?: string
  isOpen?: boolean
  /** Opens and closes `children`, for a day without `href`. */
  onToggle?: () => void
  children?: ReactNode
}) {
  const option = getSplitOption(split)
  const isRest = split === REST_DAY

  const place = (
    <div className="flex h-16 w-13 shrink-0 flex-col items-start justify-center">
      {isToday ? (
        <span className="rounded-full bg-primary-solid px-1.5 py-0.5 text-[10px] font-black uppercase text-on-primary">Today</span>
      ) : (
        <span className="text-sm font-extrabold">
          <span aria-hidden>{DAYS_OF_WEEK[day].slice(0, 3)}</span>
          <span className="sr-only">{DAYS_OF_WEEK[day]}</span>
        </span>
      )}
      {date && <span className="text-[11px] font-semibold text-muted">{formatDate(date, { day: 'numeric', month: 'short' })}</span>}
    </div>
  )

  const summary = (
    <>
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl ${
          isRest ? 'bg-surface-hover/60' : 'bg-primary/20'
        } ${isPast ? 'opacity-50' : ''}`}
        aria-hidden
      >
        {option.emoji}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className={`text-sm font-extrabold ${isPast || isRest ? 'text-foreground/70' : 'text-white'}`}>
            {isRest ? 'Rest' : option.name}
          </span>
          {isCustom && (
            <span className="rounded-full border border-foreground/25 px-2 py-0.5 text-[10px] font-bold uppercase text-foreground/80">
              Custom
            </span>
          )}
        </span>
        {detail && <span className="block text-xs text-muted">{detail}</span>}
      </span>
    </>
  )

  const tapStyles = `flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2 pr-3 text-left ${id ? 'pl-1' : 'pl-3'}`
  const content = (
    <>
      <div className="flex items-center">
        {id && (
          <DragHandle
            label={`Move ${option.name} from ${DAYS_OF_WEEK[day]}`}
            // Can be grabbed over the whole height of the card.
            className="relative ml-1 before:absolute before:-inset-x-1 before:-inset-y-3"
          />
        )}
        {href ? (
          <Link href={href} prefetch={false} className={tapStyles}>
            {summary}
            <ChevronRight size={18} className="shrink-0 text-muted" />
          </Link>
        ) : onToggle ? (
          <button type="button" onClick={onToggle} aria-expanded={isOpen} className={tapStyles}>
            {summary}
            <ChevronDown size={18} className={`shrink-0 text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </button>
        ) : (
          <div className={tapStyles}>{summary}</div>
        )}
      </div>
      {isOpen && <div className="px-2 pb-2">{children}</div>}
    </>
  )

  const cardStyles = `min-w-0 flex-1 overflow-hidden rounded-2xl border ${
    isPast ? 'border-transparent bg-surface/65' : isRest ? 'border-border bg-surface' : 'border-primary/30 bg-surface'
  }`
  return id ? (
    <SortableItem id={id} place={place} className={cardStyles}>
      {content}
    </SortableItem>
  ) : (
    <li className="flex">
      {place}
      <div className={cardStyles}>{content}</div>
    </li>
  )
}
