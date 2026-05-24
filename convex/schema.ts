import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export const evaluationStatus = v.union(
  v.literal('pending'),
  v.literal('crawling'),
  v.literal('crawled'),
  v.literal('evaluating'),
  v.literal('completed'),
  v.literal('failed'),
)

export const reviewStatus = v.union(
  v.literal('pending'),
  v.literal('processing'),
  v.literal('completed'),
  v.literal('failed'),
)

export const riskFlagCategory = v.union(
  v.literal('vague_specs'),
  v.literal('duplicate_media'),
  v.literal('price_vs_market'),
  v.literal('seller_refusal'),
  v.literal('other'),
)

export const claimChecklistItem = v.object({
  listed: v.string(),
  verifyVia: v.string(),
})

export const riskFlagItem = v.object({
  category: riskFlagCategory,
  explanation: v.string(),
})

export const comparisonSource = v.union(
  v.literal('user_pasted'),
  v.literal('model_suggested'),
)

export const comparisonRow = v.object({
  title: v.string(),
  notesOrUrl: v.optional(v.string()),
  estimatedPriceBand: v.optional(v.string()),
  differentiators: v.optional(v.string()),
  source: comparisonSource,
})

export const comparisonTable = v.object({
  subject: v.string(),
  comparisons: v.array(comparisonRow),
})

export const buyerScript = v.object({
  sellerMessages: v.array(v.string()),
  returnPolicyChecklist: v.array(v.string()),
})

export const submissionKind = v.union(
  v.literal('listing'),
  v.literal('photo'),
)

export const marketPriceBand = v.object({
  priceRange: v.string(),
  currencyAssumption: v.string(),
  notes: v.optional(v.string()),
})

export const photoPriceAnalysis = v.object({
  identifiedProduct: v.string(),
  categoryOrType: v.optional(v.string()),
  conditionGuess: v.optional(v.string()),
  newMarket: marketPriceBand,
  usedMarket: marketPriceBand,
  caveats: v.array(v.string()),
})

/** Five buckets (0–20 each) that sum to 100 with buyerDealScore. */
export const buyerDealScoreBreakdown = v.object({
  riskFlagsBand: v.number(),
  listingInformation: v.number(),
  verificationLoad: v.number(),
  comparisonPricing: v.number(),
  buyerPreparedness: v.number(),
})

export default defineSchema({
  evaluations: defineTable({
    url: v.string(),
    status: evaluationStatus,
    errorMessage: v.optional(v.string()),
    alternativesPaste: v.optional(v.string()),
    chatTranscriptPaste: v.optional(v.string()),
    submissionKind: v.optional(submissionKind),
    photoStorageId: v.optional(v.id('_storage')),
  }).index('by_status', ['status']),

  crawlResults: defineTable({
    evaluationId: v.id('evaluations'),
    url: v.string(),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    images: v.optional(v.array(v.string())),
    rawContent: v.string(),
    sourceWebsite: v.optional(v.string()),
  }).index('by_evaluationId', ['evaluationId']),

  aiReviews: defineTable({
    evaluationId: v.id('evaluations'),
    model: v.string(),
    status: reviewStatus,
    executiveSummary: v.optional(v.string()),
    claimChecklist: v.optional(v.array(claimChecklistItem)),
    riskFlags: v.optional(v.array(riskFlagItem)),
    comparisonTable: v.optional(comparisonTable),
    buyerScript: v.optional(buyerScript),
    photoPriceAnalysis: v.optional(photoPriceAnalysis),
    buyerDealScore: v.optional(v.number()),
    buyerDealScoreBreakdown: v.optional(buyerDealScoreBreakdown),
    buyerDealScoreRationale: v.optional(v.string()),
    errorMessage: v.optional(v.string()),
    completedAt: v.optional(v.number()),
  })
    .index('by_evaluationId', ['evaluationId'])
    .index('by_evaluationId_and_model', ['evaluationId', 'model']),
})
