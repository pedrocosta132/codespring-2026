import type { Doc } from '../../../convex/_generated/dataModel'
import {
  buyerDealScoreTone,
  formatBuyerDealScore,
} from '~/components/common/EvaluationLabels'
import { cn } from '~/lib/utils'

const toneClasses = {
  high: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400',
  mid: 'bg-amber-500/12 text-amber-800 dark:text-amber-400',
  low: 'bg-destructive/12 text-destructive',
} as const

export function BuyerDealScoreBadge({
  score,
  size = 'sm',
  className,
}: {
  score: number
  size?: 'sm' | 'md'
  className?: string
}) {
  const tone = buyerDealScoreTone(score)
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold tabular-nums',
        size === 'md' ? 'px-3 py-1 text-sm' : 'px-2.5 py-0.5 text-xs',
        toneClasses[tone],
        className,
      )}
    >
      {formatBuyerDealScore(score)}
    </span>
  )
}

export function BuyerDealScoreSummary({
  review,
}: {
  review: Doc<'aiReviews'>
}) {
  if (review.buyerDealScore == null) return null

  const breakdown = review.buyerDealScoreBreakdown

  return (
    <section
      aria-labelledby={`${review._id}-deal-score-heading`}
      className="border-border/50 bg-secondary/20 rounded-[1.35rem] border p-6 md:rounded-[1.5rem] md:p-8 dark:border-white/[0.08] dark:bg-white/[0.03]"
    >
      <div className="flex flex-wrap items-center gap-3 md:gap-4">
        <h3
          id={`${review._id}-deal-score-heading`}
          className="text-foreground text-xl font-semibold tracking-tight md:text-2xl"
        >
          Deal score
        </h3>
        <BuyerDealScoreBadge score={review.buyerDealScore} size="md" />
      </div>
      {review.buyerDealScoreRationale ? (
        <p className="text-muted-foreground mt-4 max-w-prose text-base leading-relaxed md:text-lg">
          {review.buyerDealScoreRationale}
        </p>
      ) : null}
      {breakdown ? (
        <details className="mt-5 group">
          <summary className="text-muted-foreground cursor-pointer text-sm font-medium hover:text-foreground md:text-base">
            How this score was calculated
          </summary>
          <ul className="text-muted-foreground mt-4 grid gap-2 text-sm md:grid-cols-2 md:text-base">
            <li>Risk flags: {breakdown.riskFlagsBand}/20</li>
            <li>Listing information: {breakdown.listingInformation}/20</li>
            <li>Verification load: {breakdown.verificationLoad}/20</li>
            <li>Comparison & pricing: {breakdown.comparisonPricing}/20</li>
            <li>Buyer preparedness: {breakdown.buyerPreparedness}/20</li>
          </ul>
        </details>
      ) : null}
    </section>
  )
}
