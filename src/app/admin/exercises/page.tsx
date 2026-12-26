import { Page, PageHeader } from '@/components/ui/Page'
import { getExerciseSuggestions } from '@/lib/data/exercises'
import { requireAdmin } from '@/lib/data/products'
import { SuggestionsClient } from './SuggestionsClient'

export const metadata = { title: 'Exercises to check' }

export default async function ExerciseReviewPage() {
  await requireAdmin()
  const suggestions = await getExerciseSuggestions()

  return (
    <Page>
      <PageHeader
        title="Exercises to check"
        subtitle="Correct what's needed, then accept it for everyone. Whoever suggested it can keep using it either way."
      />
      <SuggestionsClient suggestions={suggestions} />
    </Page>
  )
}
