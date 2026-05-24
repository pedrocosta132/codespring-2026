import { CheckIcon, XIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Doc } from '../../../convex/_generated/dataModel'
import { BuyerDealScoreSummary } from '~/components/common/BuyerDealScoreBadge'
import { riskCategoryLabel } from '~/components/common/EvaluationLabels'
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

export function AiReviewBody({ review }: { review: Doc<'aiReviews'> }) {
  if (review.status !== 'completed') return null

  return (
    <div className="flex flex-col gap-12 md:gap-14 lg:gap-16">
      <BuyerDealScoreSummary review={review} />

      {review.executiveSummary ? (
        <section aria-labelledby={`${review._id}-summary-heading`}>
          <SectionTitle id={`${review._id}-summary-heading`}>
            Executive summary
          </SectionTitle>
          {review.model !== 'listing-classifier' ? (
            <p className="text-muted-foreground mb-6 max-w-prose text-base md:mb-7 md:text-lg">
              Key takeaways before you dive into the checklist.
            </p>
          ) : null}
          <SurfaceCard
            className={cn(
              'p-7 text-[1.0625rem] leading-[1.55] md:p-9 md:text-lg md:leading-[1.6]',
              review.model === 'listing-classifier' && 'mt-6 md:mt-7',
            )}
          >
            {review.executiveSummary}
          </SurfaceCard>
        </section>
      ) : null}

      {review.claimChecklist && review.claimChecklist.length > 0 ? (
        <section aria-labelledby={`${review._id}-claims-heading`}>
          <SectionTitle id={`${review._id}-claims-heading`}>
            Claim checklist
          </SectionTitle>
          <p className="text-muted-foreground mb-6 max-w-prose text-base md:mb-8 md:text-lg">
            What the listing says and how to verify it.
          </p>
          <ol className="flex flex-col gap-5 md:gap-6">
            {review.claimChecklist.map((item, i) => (
              <li key={`${review._id}-claim-${i}`}>
                <SurfaceCard className="overflow-hidden p-0">
                  <div className="bg-muted/40 border-border/50 border-b px-6 py-3.5 dark:bg-white/[0.03] md:px-8 md:py-4">
                    <span className="text-muted-foreground text-sm font-medium tracking-wide md:text-base">
                      Step {i + 1}
                    </span>
                  </div>
                  <div className="space-y-4 px-6 py-6 md:px-8 md:py-8">
                    <p className="text-[1.0625rem] leading-[1.55] md:text-lg md:leading-[1.6]">
                      <span className="text-foreground font-semibold">Listed:</span>{' '}
                      {item.listed}
                    </p>
                    <p className="text-muted-foreground text-[1.0625rem] leading-[1.55] md:text-lg md:leading-[1.6]">
                      <span className="font-medium text-foreground/90">
                        Verify via:
                      </span>{' '}
                      {item.verifyVia}
                    </p>
                  </div>
                </SurfaceCard>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {review.riskFlags && review.riskFlags.length > 0 ? (
        <section aria-labelledby={`${review._id}-risks-heading`}>
          <SectionTitle id={`${review._id}-risks-heading`}>Risk flags</SectionTitle>
          <p className="text-muted-foreground mb-6 max-w-prose text-base md:mb-8 md:text-lg">
            Things worth a second look before you buy.
          </p>
          <ul className="flex flex-col gap-4 md:gap-5">
            {review.riskFlags.map((flag, i) => (
              <li key={`${review._id}-risk-${i}`}>
                <SurfaceCard className="flex gap-4 p-6 md:gap-5 md:p-8">
                  <div className="bg-destructive/12 flex size-11 shrink-0 items-center justify-center rounded-2xl md:size-12">
                    <XIcon
                      className="text-destructive size-5 md:size-[1.35rem]"
                      aria-hidden
                    />
                  </div>
                  <div className="min-w-0 pt-0.5">
                    <span className="text-destructive text-sm font-semibold tracking-tight md:text-base">
                      {riskCategoryLabel(flag.category)}
                    </span>
                    <p className="mt-2 text-[1.0625rem] leading-relaxed md:mt-2.5 md:text-lg md:leading-relaxed">
                      {flag.explanation}
                    </p>
                  </div>
                </SurfaceCard>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {review.comparisonTable ? (
        <section aria-labelledby={`${review._id}-comparison-heading`}>
          <SectionTitle id={`${review._id}-comparison-heading`}>
            Comparison
          </SectionTitle>
          <p className="text-muted-foreground mb-6 max-w-prose text-base md:mb-8 md:text-lg">
            This listing versus alternatives side by side.
          </p>
          <SurfaceCard className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] text-left">
                <thead>
                  <tr className="bg-muted/45 border-border/50 border-b dark:bg-white/[0.03]">
                    <th className="text-muted-foreground px-5 py-4 text-xs font-semibold uppercase tracking-wider md:px-7 md:py-5 md:text-sm md:normal-case md:tracking-tight">
                      Item
                    </th>
                    <th className="text-muted-foreground px-5 py-4 text-xs font-semibold uppercase tracking-wider md:px-7 md:py-5 md:text-sm md:normal-case md:tracking-tight">
                      Price band
                    </th>
                    <th className="text-muted-foreground px-5 py-4 text-xs font-semibold uppercase tracking-wider md:px-7 md:py-5 md:text-sm md:normal-case md:tracking-tight">
                      Differentiators
                    </th>
                    <th className="text-muted-foreground whitespace-nowrap px-5 py-4 text-xs font-semibold uppercase tracking-wider md:px-7 md:py-5 md:text-sm md:normal-case md:tracking-tight">
                      Source
                    </th>
                  </tr>
                </thead>
                <tbody className="text-[1.0625rem] md:text-[1.0625rem]">
                  {review.comparisonTable.comparisons.map((row, i) => (
                    <tr
                      key={`${review._id}-comp-${i}`}
                      className="border-border/40 border-b last:border-0"
                    >
                      <td className="align-top px-5 py-5 md:px-7 md:py-6">
                        <div className="text-foreground font-medium leading-snug">
                          {row.title}
                        </div>
                        {row.notesOrUrl ? (
                          <div className="text-muted-foreground mt-2 break-all text-sm leading-relaxed md:text-[0.9375rem]">
                            {row.notesOrUrl}
                          </div>
                        ) : null}
                      </td>
                      <td className="text-muted-foreground px-5 py-5 align-top md:px-7 md:py-6">
                        {row.estimatedPriceBand ?? '—'}
                      </td>
                      <td className="text-foreground/90 px-5 py-5 align-top md:px-7 md:py-6">
                        {row.differentiators ?? '—'}
                      </td>
                      <td className="text-muted-foreground whitespace-nowrap px-5 py-5 align-top md:px-7 md:py-6">
                        {row.source === 'user_pasted' ? 'Pasted' : 'Suggested'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>
        </section>
      ) : null}

      {review.buyerScript ? (
        <section aria-labelledby={`${review._id}-buyer-heading`}>
          <SectionTitle id={`${review._id}-buyer-heading`}>Buyer script</SectionTitle>
          <p className="text-muted-foreground mb-6 max-w-prose text-base md:mb-8 md:text-lg">
            Ready-to-send messages and a policy sanity check.
          </p>
          <div className="flex flex-col gap-10 md:gap-12">
            {review.buyerScript.sellerMessages.length > 0 ? (
              <div>
                <h4 className="mb-5 text-lg font-semibold tracking-tight md:text-xl">
                  Messages to seller
                </h4>
                <ul className="flex flex-col gap-4 md:gap-5">
                  {review.buyerScript.sellerMessages.map((msg, i) => (
                    <li key={`${review._id}-msg-${i}`}>
                      <SurfaceCard className="border-primary/25 bg-primary/[0.06] whitespace-pre-wrap p-7 text-[1.0625rem] leading-relaxed md:p-9 md:text-lg dark:bg-primary/[0.08]">
                        {msg}
                      </SurfaceCard>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {review.buyerScript.returnPolicyChecklist.length > 0 ? (
              <div>
                <h4 className="mb-5 text-lg font-semibold tracking-tight md:text-xl">
                  Return & policy checklist
                </h4>
                <ul className="flex flex-col gap-4 md:gap-5">
                  {review.buyerScript.returnPolicyChecklist.map((item, i) => (
                    <li
                      key={`${review._id}-policy-${i}`}
                      className="flex gap-4 md:gap-5"
                    >
                      <div className="bg-primary/12 flex size-11 shrink-0 items-center justify-center rounded-2xl md:size-12">
                        <CheckIcon
                          className="text-primary size-5 md:size-[1.35rem]"
                          aria-hidden
                        />
                      </div>
                      <span className="text-[1.0625rem] leading-relaxed md:pt-2 md:text-lg md:leading-relaxed">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  )
}
