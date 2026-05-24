import type { Doc } from '../../../convex/_generated/dataModel'

/** Matches `AI_MODELS` order in convex/pipeline.ts */
export const AI_MODEL_PIPELINE_ORDER = [
  'gemini-flash-lite',
  'gpt-4o-mini',
  'deepseek-v3',
] as const

const MODEL_TAB_LABELS: Record<string, string> = {
  'listing-classifier': 'Listing check',
  'gemini-photo': 'Gemini · Photo',
  'gemini-flash-lite': 'Gemini Flash Lite',
  'gpt-4o-mini': 'GPT-4o Mini',
  'deepseek-v3': 'DeepSeek V3',
  'claude-3-5-haiku': 'Claude 3.5 Haiku',
  'gpt-4o': 'GPT-4o',
  'claude-sonnet': 'Claude Sonnet',
  'gemini-pro': 'Gemini Pro',
}

export function modelTabLabel(model: string): string {
  return MODEL_TAB_LABELS[model] ?? model
}

export function sortReviewsByPipelineOrder(
  reviews: Array<Doc<'aiReviews'>>,
): Array<Doc<'aiReviews'>> {
  const orderIndex = new Map<string, number>(
    AI_MODEL_PIPELINE_ORDER.map((model, index) => [model, index]),
  )

  return [...reviews].sort((a, b) => {
    const aIndex = orderIndex.get(a.model)
    const bIndex = orderIndex.get(b.model)

    if (aIndex != null && bIndex != null) return aIndex - bIndex
    if (aIndex != null) return -1
    if (bIndex != null) return 1
    return a.model.localeCompare(b.model)
  })
}

export function defaultReviewId(
  reviews: Array<Doc<'aiReviews'>>,
): Doc<'aiReviews'>['_id'] | null {
  if (reviews.length === 0) return null

  const ordered = sortReviewsByPipelineOrder(reviews)
  const firstCompleted = ordered.find((review) => review.status === 'completed')
  return (firstCompleted ?? ordered[0])._id
}

export function reviewStatusLabel(status: Doc<'aiReviews'>['status']): string {
  switch (status) {
    case 'pending':
      return 'Queued'
    case 'processing':
      return 'Running'
    case 'completed':
      return 'Done'
    case 'failed':
      return 'Failed'
    default:
      return status
  }
}

export function buyerDealScoreTone(
  score: number,
): 'high' | 'mid' | 'low' {
  if (score >= 70) return 'high'
  if (score >= 40) return 'mid'
  return 'low'
}

export function formatBuyerDealScore(score: number): string {
  return `${score}/100`
}

export function riskCategoryLabel(
  category: NonNullable<Doc<'aiReviews'>['riskFlags']>[number]['category'],
): string {
  switch (category) {
    case 'vague_specs':
      return 'Vague specs'
    case 'duplicate_media':
      return 'Duplicate media'
    case 'price_vs_market':
      return 'Price vs market'
    case 'seller_refusal':
      return 'Seller refusal'
    case 'other':
      return 'Other'
    default:
      return category
  }
}

export function evaluationStatusLabel(
  status: Doc<'evaluations'>['status'],
): string {
  switch (status) {
    case 'pending':
      return 'Queued'
    case 'crawling':
      return 'Crawling listing'
    case 'crawled':
      return 'Listing scraped'
    case 'evaluating':
      return 'AI evaluation'
    case 'completed':
      return 'Complete'
    case 'failed':
      return 'Failed'
    default:
      return status
  }
}

export function isEvaluationInFlight(
  status: Doc<'evaluations'>['status'] | undefined,
): boolean {
  return (
    status === 'pending' ||
    status === 'crawling' ||
    status === 'crawled' ||
    status === 'evaluating'
  )
}

export function isEvaluationTerminal(
  status: Doc<'evaluations'>['status'] | undefined,
): boolean {
  return status === 'completed' || status === 'failed'
}
