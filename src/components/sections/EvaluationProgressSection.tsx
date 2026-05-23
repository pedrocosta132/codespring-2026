import { Link, getRouteApi, useNavigate } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import * as React from 'react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { EvaluationFunProgress } from '~/components/common/EvaluationFunProgress'
import { isEvaluationTerminal } from '~/components/common/EvaluationLabels'
import { HomeLayout } from '~/components/common/HomeLayout'

const routeApi = getRouteApi('/evaluate/$evaluationId/progress')

export const EvaluationProgressSection = React.memo(
  function EvaluationProgressSection() {
    const { evaluationId } = routeApi.useParams()
    const navigate = useNavigate()

    const evaluation = useQuery(api.evaluations.get, {
      evaluationId: evaluationId as Id<'evaluations'>,
    })

    React.useEffect(() => {
      if (evaluation && isEvaluationTerminal(evaluation.status)) {
        void navigate({
          to: '/evaluate/$evaluationId/results',
          params: { evaluationId },
        })
      }
    }, [evaluation, evaluationId, navigate])

    return (
      <HomeLayout>
        <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-lg flex-col items-center justify-center gap-6 px-4 text-center sm:px-8">
        {evaluation === undefined ? (
          <EvaluationFunProgress />
        ) : evaluation === null ? (
          <>
            <h1 className="text-xl font-semibold tracking-tight">
              Evaluation not found
            </h1>
            <p className="text-muted-foreground text-sm">
              This link may be invalid or expired.
            </p>
            <Link
              to="/"
              className="text-primary text-sm font-medium underline-offset-4 hover:underline"
            >
              Start a new evaluation
            </Link>
          </>
        ) : (
          <EvaluationFunProgress
            url={evaluation.url}
            submissionKind={evaluation.submissionKind ?? 'listing'}
            errorMessage={
              evaluation.errorMessage ? evaluation.errorMessage : undefined
            }
          />
        )}
        </div>
      </HomeLayout>
    )
  },
)
