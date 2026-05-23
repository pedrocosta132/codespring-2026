import { createFileRoute } from '@tanstack/react-router'
import { EvaluationProgressSection } from '~/components/sections/EvaluationProgressSection'

export const Route = createFileRoute('/evaluate/$evaluationId/progress')({
  component: EvaluationProgressPage,
})

function EvaluationProgressPage() {
  return <EvaluationProgressSection />
}
