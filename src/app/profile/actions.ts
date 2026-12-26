'use server'

import { revalidatePath } from 'next/cache'
import { dbFail, fail, ok } from '@/lib/data/action-result'
import { getSession, updateAccount } from '@/lib/data/session'
import { PROFILE_PICTURE_KEY, isProfilePicture } from '@/lib/profile-pictures'
import type { ActionResult } from '@/lib/types'

/** Makes one of the ready-made pictures the user's profile picture. */
export async function saveProfilePicture(id: string): Promise<ActionResult> {
  if (!isProfilePicture(id)) return fail('Pick one of the pictures.')

  const { supabase } = await getSession()
  const error = await updateAccount(supabase, { [PROFILE_PICTURE_KEY]: id })
  if (error) return dbFail('saveProfilePicture', error, 'Could not save your picture. Please try again.')
  revalidatePath('/dashboard')
  revalidatePath('/profile')
  return ok()
}
