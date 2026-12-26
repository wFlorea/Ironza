import Image from 'next/image'
import { Moon } from 'lucide-react'
import { getSplitOption } from '@/lib/splits'
import type { MuscleGroup, SplitType } from '@/lib/types'

/** Shared by both pictures; the size and the corners come with `className`. */
const tileStyles = 'block shrink-0 overflow-hidden bg-surface bg-gradient-to-b from-background/60 to-background/25'

/** Goes up when the pictures change, because phones keep the ones they have for a day or longer (see `next.config.ts`). */
const PICTURES_VERSION = 3

/** The ring keeps the darker gold apart from the purple page. */
const dotStyles = 'h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-surface'

/** The size next to the title of a page. */
export const headerPicture = 'h-14 w-14 rounded-2xl'

/**
 * The Ironza figure with the muscles a workout trains most in gold and the ones that help in a darker gold, or a moon on a
 * rest day. The name is always next to it, so screen readers skip it.
 */
export function SplitPicture({ split, className = 'h-11 w-11 rounded-xl' }: { split: SplitType; className?: string }) {
  const { picture } = getSplitOption(split)
  if (picture) return <Picture name={picture} className={className} />
  return (
    <span className={`flex shrink-0 items-center justify-center bg-surface-hover/60 text-muted ${className}`} aria-hidden>
      <Moon className="h-[45%] w-[45%]" />
    </span>
  )
}

/** The same figure with one muscle group in gold, for an exercise that trains it. */
export function MuscleGroupPicture({ group, className = 'h-10 w-10 rounded-xl' }: { group: MuscleGroup; className?: string }) {
  return <Picture name={group} className={className} />
}

/** What the two colours in the pictures mean. */
export function MuscleKey({ className = '' }: { className?: string }) {
  return (
    <p className={`ml-0.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted ${className}`}>
      <span className="flex items-center gap-2">
        <span className={`${dotStyles} bg-primary-solid`} aria-hidden /> Trained most
      </span>
      <span className="flex items-center gap-2">
        <span className={`${dotStyles} bg-primary-deep`} aria-hidden /> Helps
      </span>
    </p>
  )
}

function Picture({ name, className }: { name: string; className: string }) {
  return (
    <span className={`${tileStyles} ${className}`} aria-hidden>
      <Image src={`/muscles/${name}.webp?v=${PICTURES_VERSION}`} alt="" width={400} height={400} unoptimized className="h-full w-full object-cover" />
    </span>
  )
}
