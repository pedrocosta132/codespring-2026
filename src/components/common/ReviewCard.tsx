import type { Doc } from '../../../convex/_generated/dataModel'
import { AiReviewBody } from '~/components/common/AiReviewBody'
import { PhotoAiReviewBody } from '~/components/common/PhotoAiReviewBody'
import { reviewStatusLabel } from '~/components/common/EvaluationLabels'
import { Button } from '~/components/ui/button'
import { cn } from '~/lib/utils'

export function ReviewStatusBadge({
  status,
  size = 'sm',
}: {
  status: Doc<'aiReviews'>['status']
  size?: 'sm' | 'md'
}) {
  if (status === 'completed') return null

  return (
    <span
      className={cn(
        'rounded-full font-medium',
        size === 'md' ? 'px-3 py-1 text-sm' : 'px-2 py-0.5 text-xs',
        status === 'completed' && 'bg-primary/10 text-primary',
        status === 'failed' && 'bg-destructive/10 text-destructive',
        (status === 'pending' || status === 'processing') &&
          'bg-muted text-muted-foreground',
      )}
    >
      {reviewStatusLabel(status)}
    </span>
  )
}

export function ReviewPanelContent({
  review,
  onRetry,
  retrying,
}: {
  review: Doc<'aiReviews'>
  onRetry?: () => void | Promise<void>
  retrying?: boolean
}) {
  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {review.status === 'failed' && review.errorMessage ? (
        <p className="text-destructive text-sm">{review.errorMessage}</p>
      ) : null}

      {review.status === 'failed' && onRetry ? (
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={retrying}
            onClick={() => void onRetry()}
          >
            {retrying ? 'Retrying…' : 'Retry evaluation'}
          </Button>
        </div>
      ) : null}

      {review.status === 'pending' || review.status === 'processing' ? (
        <p className="text-muted-foreground text-sm">
          {review.status === 'pending'
            ? 'Waiting in queue…'
            : 'Generating evaluation…'}
        </p>
      ) : null}

      {review.photoPriceAnalysis ? (
        <PhotoAiReviewBody review={review} />
      ) : (
        <AiReviewBody review={review} />
      )}
    </div>
  )
}
