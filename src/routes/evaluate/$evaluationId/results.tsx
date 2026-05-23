import { createFileRoute } from '@tanstack/react-router'
import { EvaluationResultsSection } from '~/components/sections/EvaluationResultsSection'

export const Route = createFileRoute('/evaluate/$evaluationId/results')({
  component: EvaluationResultsPage,
})

function EvaluationResultsPage() {
  return <EvaluationResultsSection />
}
