import { Page, PageHeader } from '@/components/ui/Page'
import { getProMembers } from '@/lib/data/pro'
import { requireAdmin } from '@/lib/data/products'
import { ProClient } from './ProClient'

export const metadata = { title: 'Pro members' }

export default async function ProMembersPage() {
  await requireAdmin()
  const members = await getProMembers()

  return (
    <Page>
      <PageHeader title="Pro members" subtitle="Pro is free while it's being tested. It adds photo scanning to the food log." />
      <ProClient members={members} />
    </Page>
  )
}
