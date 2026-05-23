import { createFileRoute } from '@tanstack/react-router'
import { EvaluationsBrowseSection } from '~/components/sections/EvaluationsBrowseSection'

export const Route = createFileRoute('/evaluations')({
  component: EvaluationsBrowsePage,
})

function EvaluationsBrowsePage() {
  return <EvaluationsBrowseSection />
}
