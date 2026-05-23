import type { ReactNode } from 'react'
import type { Doc } from '../../../convex/_generated/dataModel'
import { cn } from '~/lib/utils'

function SectionTitle({
  id,
  children,
}: {
  id: string
  children: ReactNode
}) {
  return (
    <h3
      id={id}
      className="text-foreground mb-1 text-xl font-semibold tracking-tight md:text-2xl"
    >
      {children}
    </h3>
  )
}

function SurfaceCard({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'border-border/60 bg-secondary/25 rounded-[1.35rem] border md:rounded-[1.5rem] dark:bg-white/[0.04] dark:border-white/[0.08]',
        className,
      )}
    >
      {children}
    </div>
  )
}

function MarketBlock({
  label,
  market,
}: {
  label: string
  market: NonNullable<Doc<'aiReviews'>['photoPriceAnalysis']>['newMarket']
}) {
  return (
    <SurfaceCard className="p-7 md:p-9">
      <p className="text-muted-foreground text-sm font-medium tracking-wide uppercase">
        {label}
      </p>
      <p className="mt-3 text-2xl font-semibold tracking-tight md:text-3xl">
        {market.priceRange}
      </p>
      <p className="text-muted-foreground mt-2 text-sm">
        Currency assumption: {market.currencyAssumption}
      </p>
      {market.notes ? (
        <p className="text-foreground/90 mt-4 text-[1.0625rem] leading-relaxed md:text-lg">
          {market.notes}
        </p>
      ) : null}
    </SurfaceCard>
  )
}

export function PhotoAiReviewBody({ review }: { review: Doc<'aiReviews'> }) {
  if (review.status !== 'completed' || !review.photoPriceAnalysis) return null

  const analysis = review.photoPriceAnalysis

  return (
    <div className="flex flex-col gap-12 md:gap-14 lg:gap-16">
      {review.executiveSummary ? (
        <section aria-labelledby={`${review._id}-summary-heading`}>
          <SectionTitle id={`${review._id}-summary-heading`}>
            Executive summary
          </SectionTitle>
          <p className="text-muted-foreground mb-6 max-w-prose text-base md:mb-7 md:text-lg">
            Headline from your photo analysis.
          </p>
          <SurfaceCard className="p-7 text-[1.0625rem] leading-[1.55] md:p-9 md:text-lg md:leading-[1.6]">
            {review.executiveSummary}
          </SurfaceCard>
        </section>
      ) : null}

      <section aria-labelledby={`${review._id}-product-heading`}>
        <SectionTitle id={`${review._id}-product-heading`}>
          Identified product
        </SectionTitle>
        <SurfaceCard className="p-7 md:p-9">
          <p className="text-[1.0625rem] font-semibold leading-snug md:text-xl">
            {analysis.identifiedProduct}
          </p>
          {analysis.categoryOrType ? (
            <p className="text-muted-foreground mt-3 text-sm md:text-base">
              Category: {analysis.categoryOrType}
            </p>
          ) : null}
          {analysis.conditionGuess ? (
            <p className="text-muted-foreground mt-2 text-sm md:text-base">
              Condition guess: {analysis.conditionGuess}
            </p>
          ) : null}
        </SurfaceCard>
      </section>

      <section aria-labelledby={`${review._id}-pricing-heading`}>
        <SectionTitle id={`${review._id}-pricing-heading`}>
          Market price analysis
        </SectionTitle>
        <p className="text-muted-foreground mb-6 max-w-prose text-base md:mb-8 md:text-lg">
          Typical new vs used bands in euros — not live marketplace quotes.
        </p>
        <div className="grid gap-5 md:grid-cols-2 md:gap-6">
          <MarketBlock label="New market" market={analysis.newMarket} />
          <MarketBlock label="Used market" market={analysis.usedMarket} />
        </div>
      </section>

      {analysis.caveats.length > 0 ? (
        <section aria-labelledby={`${review._id}-caveats-heading`}>
          <SectionTitle id={`${review._id}-caveats-heading`}>Caveats</SectionTitle>
          <ul className="flex flex-col gap-3 md:gap-4">
            {analysis.caveats.map((item, i) => (
              <li key={`${review._id}-caveat-${i}`}>
                <SurfaceCard className="p-6 text-[1.0625rem] leading-relaxed md:p-8 md:text-lg">
                  {item}
                </SurfaceCard>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
