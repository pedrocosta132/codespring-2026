import * as React from 'react'
import type { Doc, Id } from '../../../convex/_generated/dataModel'
import { BuyerDealScoreBadge } from '~/components/common/BuyerDealScoreBadge'
import {
  defaultReviewId,
  formatBuyerDealScore,
  modelTabLabel,
  sortReviewsByPipelineOrder,
} from '~/components/common/EvaluationLabels'
import {
  ReviewPanelContent,
  ReviewStatusBadge,
} from '~/components/common/ReviewCard'
import { Button } from '~/components/ui/button'
import { Card, CardContent } from '~/components/ui/card'
import { cn } from '~/lib/utils'
import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react'

const AI_EVALUATION_HEADING_ID = 'ai-evaluation-heading'

function scrollAiEvaluationHeadingIntoView(
  activeTabReviewId?: Id<'aiReviews'>,
) {
  document.getElementById(AI_EVALUATION_HEADING_ID)?.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  })
  if (activeTabReviewId) {
    document
      .getElementById(`review-tab-${activeTabReviewId}`)
      ?.focus({ preventScroll: true })
  }
}

export function ReviewsPanel({
  reviews,
  evaluationStatus,
  onRetryReview,
  retryingReviewId,
}: {
  reviews: Array<Doc<'aiReviews'>> | undefined
  evaluationStatus: Doc<'evaluations'>['status'] | undefined
  onRetryReview: (reviewId: Id<'aiReviews'>) => void | Promise<void>
  retryingReviewId: Id<'aiReviews'> | null
}) {
  const orderedReviews = React.useMemo(
    () => (reviews ? sortReviewsByPipelineOrder(reviews) : []),
    [reviews],
  )

  const [selectedReviewId, setSelectedReviewId] =
    React.useState<Id<'aiReviews'> | null>(null)

  const scrollHeadingAfterSelectFromFooter = React.useRef(false)

  React.useEffect(() => {
    if (orderedReviews.length === 0) {
      setSelectedReviewId(null)
      return
    }

    const stillExists = orderedReviews.some(
      (review) => review._id === selectedReviewId,
    )
    if (selectedReviewId == null || !stillExists) {
      setSelectedReviewId(defaultReviewId(orderedReviews))
    }
  }, [orderedReviews, selectedReviewId])

  const selectedReview =
    orderedReviews.find((review) => review._id === selectedReviewId) ?? null

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null
    const lastIndex = orderedReviews.length - 1

    switch (event.key) {
      case 'ArrowLeft':
        nextIndex = index === 0 ? lastIndex : index - 1
        break
      case 'ArrowRight':
        nextIndex = index === lastIndex ? 0 : index + 1
        break
      case 'Home':
        nextIndex = 0
        break
      case 'End':
        nextIndex = lastIndex
        break
      default:
        return
    }

    event.preventDefault()
    setSelectedReviewId(orderedReviews[nextIndex]._id)
  }

  const handleSwitchToAnotherModel = (reviewId: Id<'aiReviews'>) => {
    document.getElementById('review-tab-list-heading')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
    setSelectedReviewId(reviewId)
  }

  const sectionLead = (
    <header className="space-y-2">
      <h2
        id={AI_EVALUATION_HEADING_ID}
        className="text-2xl font-semibold tracking-tight md:text-[1.75rem]"
      >
        AI evaluation
      </h2>
      {!(
        orderedReviews.length === 1 &&
        orderedReviews[0]?.model === 'listing-classifier'
      ) ? (
        <p className="text-muted-foreground max-w-2xl text-base leading-relaxed md:text-[1.0625rem]">
          Compare reports from different models for the same listing.
        </p>
      ) : null}
    </header>
  )

  return (
    <section
      id="ai-evaluation-section"
      aria-labelledby={AI_EVALUATION_HEADING_ID}
      className="space-y-8"
    >
      {sectionLead}
      <span id="review-tab-list-heading" className="sr-only"></span>
      {reviews === undefined ? (
        <p className="text-muted-foreground text-base">Loading evaluation…</p>
      ) : orderedReviews.length === 0 ? (
        <p className="text-muted-foreground text-base leading-relaxed">
          {evaluationStatus === 'failed'
            ? 'No AI evaluation was created (pipeline failed before review).'
            : evaluationStatus === 'completed' ||
                evaluationStatus === 'evaluating'
              ? 'Waiting for evaluation rows…'
              : 'Evaluation starts after the crawl completes.'}
        </p>
      ) : (
        <>
          <div
            role="tablist"
            aria-label="AI model reports"
            className="flex w-full gap-2 rounded-[1.75rem] bg-black/[0.035] p-2 dark:bg-white/[0.06] md:gap-3 md:p-2.5"
          >
            {orderedReviews.map((review, index) => {
              const selected = review._id === selectedReviewId
              const showScore =
                review.status === 'completed' &&
                review.buyerDealScore != null
              const tabLabel = modelTabLabel(review.model)
              const ariaLabel = showScore
                ? `${tabLabel}, deal score ${formatBuyerDealScore(review.buyerDealScore!)}`
                : tabLabel

              return (
                <button
                  key={review._id}
                  type="button"
                  role="tab"
                  id={`review-tab-${review._id}`}
                  aria-selected={selected}
                  aria-controls={`review-panel-${review._id}`}
                  aria-label={ariaLabel}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setSelectedReviewId(review._id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={cn(
                    'flex min-h-14 min-w-0 flex-1 basis-0 flex-col items-center justify-center gap-2 rounded-2xl px-3 py-3.5 text-center text-base font-medium transition-[color,background,box-shadow,transform] duration-200 sm:flex-row sm:gap-3 md:min-h-[3.75rem] md:px-5 md:py-4 md:text-lg lg:px-8',
                    selected
                      ? 'bg-background text-foreground shadow-[0_4px_24px_-6px_rgba(0,0,0,0.18)] ring-1 ring-black/[0.06] dark:shadow-[0_4px_32px_-8px_rgba(0,0,0,0.55)] dark:ring-white/10'
                      : 'text-muted-foreground hover:bg-background/55 hover:text-foreground active:scale-[0.99] dark:hover:bg-white/[0.04]',
                  )}
                >
                  <span className="min-w-0 max-w-full break-words leading-snug">
                    {tabLabel}
                  </span>
                  {showScore || review.status !== 'completed' ? (
                    <span className="flex flex-wrap items-center justify-center gap-2">
                      {showScore ? (
                        <BuyerDealScoreBadge score={review.buyerDealScore!} />
                      ) : null}
                      <ReviewStatusBadge status={review.status} size="md" />
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>

          <Card className="border-border/50 rounded-[2rem] shadow-[0_12px_48px_-22px_rgba(0,0,0,0.18)] dark:border-white/[0.08] dark:shadow-[0_12px_60px_-24px_rgba(0,0,0,0.75)] md:rounded-[2.25rem]">
            <CardContent className="p-6 md:p-10 lg:p-12 xl:p-14">
              {selectedReview ? (
                <>
                  <div
                    role="tabpanel"
                    id={`review-panel-${selectedReview._id}`}
                    aria-labelledby={`review-tab-${selectedReview._id}`}
                  >
                    <ReviewPanelContent
                      review={selectedReview}
                      onRetry={
                        selectedReview.status === 'failed'
                          ? () => onRetryReview(selectedReview._id)
                          : undefined
                      }
                      retrying={retryingReviewId === selectedReview._id}
                    />
                  </div>

                  {orderedReviews.length > 1 ? (
                    <nav
                      aria-label="Switch to another model report"
                      className="border-border/40 mt-8 flex flex-col gap-3 border-t pt-6 md:mt-10 md:pt-8 dark:border-white/[0.06]"
                    >
                      <div className="flex flex-wrap gap-2 items-center justify-between">
                        {orderedReviews
                          .filter((review) => review._id !== selectedReview._id)
                          .map((review, index) => {
                            return (
                              <Button
                                key={review._id}
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="rounded-full font-medium text-muted-foreground hover:text-foreground"
                                onClick={() =>
                                  handleSwitchToAnotherModel(review._id)
                                }
                              >
                                {index === 0 && (
                                  <ArrowLeftIcon
                                    className="size-4"
                                    aria-hidden
                                  />
                                )}
                                {modelTabLabel(review.model)}
                                {index === 1 && (
                                  <ArrowRightIcon
                                    className="size-4"
                                    aria-hidden
                                  />
                                )}
                              </Button>
                            )
                          })}
                      </div>
                    </nav>
                  ) : null}
                </>
              ) : null}
            </CardContent>
          </Card>
        </>
      )}
    </section>
  )
}
