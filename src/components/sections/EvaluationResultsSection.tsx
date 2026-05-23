import { Link, getRouteApi, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery } from 'convex/react'
import * as React from 'react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { ListingHero } from '~/components/common/ListingHero'
import { isEvaluationInFlight } from '~/components/common/EvaluationLabels'
import { HomeLayout } from '~/components/common/HomeLayout'
import { ReviewsPanel } from '~/components/common/ReviewsPanel'

const routeApi = getRouteApi('/evaluate/$evaluationId/results')

export const EvaluationResultsSection = React.memo(
  function EvaluationResultsSection() {
    const { evaluationId } = routeApi.useParams()
    const navigate = useNavigate()
    const evalId = evaluationId as Id<'evaluations'>

    const [submitError, setSubmitError] = React.useState<string | null>(null)
    const [retryingReviewId, setRetryingReviewId] =
      React.useState<Id<'aiReviews'> | null>(null)

    const retryReview = useMutation(api.evaluations.retryReview)

    const evaluation = useQuery(api.evaluations.get, { evaluationId: evalId })
    const crawlResult = useQuery(api.evaluations.getCrawlResult, {
      evaluationId: evalId,
    })
    const reviews = useQuery(api.evaluations.getReviews, {
      evaluationId: evalId,
    })

    React.useEffect(() => {
      if (evaluation && isEvaluationInFlight(evaluation.status)) {
        void navigate({
          to: '/evaluate/$evaluationId/progress',
          params: { evaluationId },
        })
      }
    }, [evaluation, evaluationId, navigate])

    return (
      <HomeLayout>
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 sm:px-8 lg:px-12">
        <div className="flex flex-col gap-2">
          <Link
            to="/"
            className="text-muted-foreground text-sm underline-offset-4 hover:underline"
          >
            ← Home
          </Link>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              Evaluation results
            </h1>
            {evaluation && isEvaluationInFlight(evaluation.status) ? (
              <Link
                to="/evaluate/$evaluationId/progress"
                params={{ evaluationId }}
                className="text-muted-foreground text-sm underline-offset-4 hover:underline"
              >
                View progress
              </Link>
            ) : null}
          </div>
        </div>

        {evaluation === undefined ? (
          <p className="text-muted-foreground text-sm">Loading…</p>
        ) : evaluation === null ? (
          <div className="flex flex-col gap-2">
            <p className="text-destructive text-sm">Evaluation not found.</p>
            <Link
              to="/"
              className="text-primary text-sm underline-offset-4 hover:underline"
            >
              Start a new evaluation
            </Link>
          </div>
        ) : (
          <>
            {evaluation.status === 'failed' && evaluation.errorMessage ? (
              <p className="text-destructive text-sm">
                {evaluation.errorMessage}
              </p>
            ) : null}

            {crawlResult === undefined ? (
              <p className="text-muted-foreground text-sm">
                Waiting for crawl data…
              </p>
            ) : crawlResult === null ? (
              <p className="text-muted-foreground text-sm">
                {evaluation.status === 'failed'
                  ? 'No crawl result (pipeline failed).'
                  : 'No crawl result yet.'}
              </p>
            ) : (
              <ListingHero
                result={crawlResult}
                isPhoto={evaluation.submissionKind === 'photo'}
              />
            )}

            {submitError ? (
              <p className="text-destructive text-sm">{submitError}</p>
            ) : null}

            <ReviewsPanel
              reviews={reviews}
              evaluationStatus={evaluation.status}
              onRetryReview={async (reviewId) => {
                setRetryingReviewId(reviewId)
                try {
                  await retryReview({ reviewId })
                } catch (e) {
                  console.error(e)
                  setSubmitError(
                    e instanceof Error ? e.message : 'Could not retry review',
                  )
                } finally {
                  setRetryingReviewId(null)
                }
              }}
              retryingReviewId={retryingReviewId}
            />

            <Link
              to="/"
              className="border-border bg-background hover:bg-muted hover:text-foreground inline-flex h-9 w-fit items-center justify-center rounded-md border px-2.5 text-sm font-medium shadow-xs"
            >
              Evaluate another product
            </Link>
          </>
        )}
        </div>
      </HomeLayout>
    )
  },
)
