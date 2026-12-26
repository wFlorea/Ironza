import Image from 'next/image'
import type { ProfilePicture as Picture } from '@/lib/types'

/** Goes up when the pictures change, because phones keep the ones they have for a day or longer (see `next.config.ts`). */
const PICTURES_VERSION = 1

/** One of the ready-made profile pictures, in a circle. What's around it says whose it is, so screen readers skip it. */
export function ProfilePicture({
  picture,
  eager = false,
  className = 'h-14 w-14',
}: {
  picture: Picture
  /** At the top of a page: loads it straight away. */
  eager?: boolean
  className?: string
}) {
  return (
    <Image
      src={`/profile-pictures/${picture.id}.webp?v=${PICTURES_VERSION}`}
      alt=""
      width={360}
      height={360}
      unoptimized
      loading={eager ? 'eager' : 'lazy'}
      className={`shrink-0 rounded-full bg-surface object-cover ${className}`}
    />
  )
}
