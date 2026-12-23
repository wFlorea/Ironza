import 'server-only'
import type { ProMember } from '@/lib/types'
import { createAdminClient } from '@/utils/supabase/admin'
import { getSession } from './session'

type Admin = ReturnType<typeof createAdminClient>

const PAGE_SIZE = 1000

/** Whether the signed-in user has the Pro plan. A failed read counts as no Pro, so it can't break the page asking. */
export async function hasPro(): Promise<boolean> {
  const { user, supabase } = await getSession()
  const { data, error } = await supabase.from('pro_members').select('user_id').eq('user_id', user.id).maybeSingle()
  if (error) console.error('hasPro:', error.message)
  return Boolean(data)
}

/** Everyone with Pro, newest first. */
export async function getProMembers(): Promise<ProMember[]> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('pro_members')
    .select('user_id, created_at')
    .order('created_at', { ascending: false })
    .returns<{ user_id: string; created_at: string }[]>()
  if (error) throw new Error(`getProMembers: ${error.message}`)

  return Promise.all(
    data.map(async (row) => {
      const { data: found } = await admin.auth.admin.getUserById(row.user_id)
      return { userId: row.user_id, email: found.user?.email ?? 'Unknown email', since: row.created_at }
    })
  )
}

/** The id of the account with this email, or null. Supabase can't look one up by email, so this goes through them all. */
export async function findUserId(admin: Admin, email: string): Promise<string | null> {
  const wanted = email.toLowerCase()
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PAGE_SIZE })
    if (error) throw new Error(error.message)
    const match = data.users.find((user) => user.email?.toLowerCase() === wanted)
    if (match) return match.id
    if (data.users.length < PAGE_SIZE) return null
  }
}
