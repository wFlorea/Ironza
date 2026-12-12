import Image from 'next/image'

/**
 * The Ironza app icon (`public/icon.svg`): the gold iron bar on its charcoal rounded tile.
 * It always sits next to the name, so screen readers skip it.
 */
export function Logo({ size = 48, className = '' }: { size?: number; className?: string }) {
  return <Image src="/icon.svg" alt="" width={size} height={size} unoptimized className={className} />
}
