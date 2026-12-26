// The ready-made profile pictures. They're our own, in `public/profile-pictures/`, and named after their id.
import type { AuthUser } from '@/utils/supabase/auth-user'
import type { ProfilePicture } from './types'

/** In the order they're offered. Add new ones at the end (see `STARTERS`). */
export const PROFILE_PICTURES: ProfilePicture[] = [
  { id: 'gorilla', name: 'Gorilla' },
  { id: 'lion', name: 'Lion' },
  { id: 'rabbit', name: 'Rabbit' },
  { id: 'bulldog', name: 'Bulldog' },
  { id: 'wolf', name: 'Wolf' },
  { id: 'shark', name: 'Shark' },
  { id: 'panda', name: 'Panda' },
  { id: 'tiger', name: 'Tiger' },
  { id: 'crocodile', name: 'Crocodile' },
  { id: 'cat', name: 'Cat' },
  { id: 'bear', name: 'Bear' },
  { id: 'rhino', name: 'Rhino' },
  { id: 'fox', name: 'Fox' },
  { id: 'bull', name: 'Bull' },
  { id: 'koala', name: 'Koala' },
  { id: 'kettlebell', name: 'Kettlebell' },
]

/** Accounts start with one of the first this many. It never changes, so a picture added later doesn't change anyone's. */
const STARTERS = 16

/** Where the pick is kept: in the account's user_metadata, like the name. */
export const PROFILE_PICTURE_KEY = 'profile_picture'

export function isProfilePicture(id: unknown): id is string {
  return PROFILE_PICTURES.some((picture) => picture.id === id)
}

/** The picture someone picked. Until they do it goes by their account, so people don't all start with the same one. */
export function getProfilePicture({ id, user_metadata }: AuthUser): ProfilePicture {
  const picked = PROFILE_PICTURES.find((picture) => picture.id === user_metadata?.[PROFILE_PICTURE_KEY])
  // Account ids are random hex digits.
  return picked ?? PROFILE_PICTURES[(parseInt(id.slice(0, 8), 16) || 0) % STARTERS]
}
