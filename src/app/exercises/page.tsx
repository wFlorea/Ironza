import { ExerciseBrowser } from '@/components/ExerciseBrowser'
import { Page, PageHeader } from '@/components/ui/Page'
import { getCustomExercises } from '@/lib/data/exercises'

export const metadata = { title: 'Exercise library' }

export default async function ExercisesPage() {
  const customExercises = await getCustomExercises()
  return (
    <Page>
      <PageHeader title="Exercise library" subtitle="Search by name or filter by muscle group to see how each exercise is done." />
      <ExerciseBrowser custom={customExercises} />
    </Page>
  )
}
