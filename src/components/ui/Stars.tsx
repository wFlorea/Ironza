import { Star } from 'lucide-react'

/** A rating out of 5. */
export function Stars({ count, size = 14 }: { count: number; size?: number }) {
  return (
    <span role="img" aria-label={`${count} out of 5 stars`} className="flex shrink-0 gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={size} className={i < count ? 'fill-primary text-primary' : 'text-control'} />
      ))}
    </span>
  )
}
