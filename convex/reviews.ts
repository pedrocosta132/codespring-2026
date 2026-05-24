import { v } from 'convex/values'
import { internalMutation } from './_generated/server'
import {
  buyerDealScoreBreakdown,
  buyerScript,
  claimChecklistItem,
  comparisonTable,
  photoPriceAnalysis,
  riskFlagItem,
} from './schema'

export const finalizeNonProductListing = internalMutation({
  args: {
    evaluationId: v.id('evaluations'),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert('aiReviews', {
      evaluationId: args.evaluationId,
      model: 'listing-classifier',
      status: 'completed',
      executiveSummary: args.message,
      completedAt: Date.now(),
    })
    await ctx.db.patch('evaluations', args.evaluationId, {
      status: 'completed',
    })
  },
})

export const createPendingReview = internalMutation({
  args: {
    evaluationId: v.id('evaluations'),
    model: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert('aiReviews', {
      evaluationId: args.evaluationId,
      model: args.model,
      status: 'pending',
    })
  },
})

export const updateReview = internalMutation({
  args: {
    reviewId: v.id('aiReviews'),
    status: v.union(
      v.literal('processing'),
      v.literal('completed'),
      v.literal('failed'),
    ),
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
  },
  handler: async (ctx, args) => {
    const { reviewId, ...fields } = args
    if (args.status === 'completed') {
      ;(fields as Record<string, unknown>).completedAt = Date.now()
    }
    await ctx.db.patch('aiReviews', reviewId, fields)
  },
})

export const checkAllComplete = internalMutation({
  args: {
    evaluationId: v.id('evaluations'),
  },
  handler: async (ctx, args) => {
    const reviews = await ctx.db
      .query('aiReviews')
      .withIndex('by_evaluationId', (q) =>
        q.eq('evaluationId', args.evaluationId),
      )
      .take(20)

    const allDone = reviews.every(
      (r) => r.status === 'completed' || r.status === 'failed',
    )

    if (allDone) {
      const anySuccess = reviews.some((r) => r.status === 'completed')
      await ctx.db.patch('evaluations', args.evaluationId, {
        status: anySuccess ? ('completed' as const) : ('failed' as const),
      })
    }
  },
})
