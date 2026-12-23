'use server'

import { revalidatePath } from 'next/cache'
import { dbFail, fail, ok } from '@/lib/data/action-result'
import { findUserId } from '@/lib/data/pro'
import { requireAdmin } from '@/lib/data/products'
import type { ActionResult } from '@/lib/types'
import { createAdminClient } from '@/utils/supabase/admin'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Gives the account with this email the Pro plan. */
export async function givePro(email: string): Promise<ActionResult> {
  await requireAdmin()
  const address = typeof email === 'string' ? email.trim() : ''
  if (!address.includes('@')) return fail('Enter the email they sign in with.')

  const admin = createAdminClient()
  let userId: string | null
  try {
    userId = await findUserId(admin, address)
  } catch (error) {
    return dbFail('givePro', error as Error, 'Could not look up the account. Please try again.')
  }
  if (!userId) return fail('No account uses that email. They need to sign up first.')

  const { error } = await admin.from('pro_members').upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true })
  if (error) return dbFail('givePro', error, 'Could not give them Pro. Please try again.')
  revalidatePath('/admin/pro')
  return ok()
}

/** Takes the Pro plan away again. What they logged with it stays. */
export async function removePro(userId: string): Promise<ActionResult> {
  await requireAdmin()
  if (typeof userId !== 'string' || !UUID.test(userId)) return fail('Unknown account.')

  const { error } = await createAdminClient().from('pro_members').delete().eq('user_id', userId)
  if (error) return dbFail('removePro', error, 'Could not take Pro away. Please try again.')
  revalidatePath('/admin/pro')
  return ok()
}
