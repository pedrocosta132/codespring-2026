import { v } from 'convex/values'
import { mutation, query } from './_generated/server'
import { internal } from './_generated/api'
import { PHOTO_EVALUATION_URL } from './crawl'

const MAX_PASTE_CHARS = 10_000

async function resolvePhotoImageUrl(
  ctx: { storage: { getUrl: (id: import('./_generated/dataModel').Id<'_storage'>) => Promise<string | null> } },
  photoStorageId: import('./_generated/dataModel').Id<'_storage'> | undefined,
): Promise<string | undefined> {
  if (!photoStorageId) return undefined
  const url = await ctx.storage.getUrl(photoStorageId)
  return url ?? undefined
}

function truncatePaste(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  if (!trimmed) return undefined
  return trimmed.length > MAX_PASTE_CHARS
    ? trimmed.slice(0, MAX_PASTE_CHARS)
    : trimmed
}

export const generatePhotoUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const uploadUrl = await ctx.storage.generateUploadUrl()
    const evaluationId = await ctx.db.insert('evaluations', {
      url: PHOTO_EVALUATION_URL,
      status: 'pending',
      submissionKind: 'photo',
    })
    return { uploadUrl, evaluationId }
  },
})

export const finalizePhotoSubmission = mutation({
  args: {
    evaluationId: v.id('evaluations'),
    storageId: v.id('_storage'),
  },
  handler: async (ctx, args) => {
    const evaluation = await ctx.db.get('evaluations', args.evaluationId)
    if (!evaluation) {
      throw new Error('Evaluation not found')
    }
    if (evaluation.submissionKind !== 'photo') {
      throw new Error('Not a photo evaluation')
    }

    const metadata = await ctx.db.system.get('_storage', args.storageId)
    if (!metadata) {
      throw new Error('Uploaded file not found')
    }

    await ctx.runMutation(internal.crawl.savePhotoIngest, {
      evaluationId: args.evaluationId,
      photoStorageId: args.storageId,
    })

    await ctx.scheduler.runAfter(0, internal.pipeline.startPhotoReview, {
      evaluationId: args.evaluationId,
    })

    return args.evaluationId
  },
})

export const submit = mutation({
  args: {
    url: v.string(),
    alternativesPaste: v.optional(v.string()),
    chatTranscriptPaste: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const evaluationId = await ctx.db.insert('evaluations', {
      url: args.url,
      status: 'pending',
      alternativesPaste: truncatePaste(args.alternativesPaste),
      chatTranscriptPaste: truncatePaste(args.chatTranscriptPaste),
    })

    await ctx.scheduler.runAfter(0, internal.pipeline.startCrawl, {
      evaluationId,
    })

    return evaluationId
  },
})

export const retryReview = mutation({
  args: {
    reviewId: v.id('aiReviews'),
  },
  handler: async (ctx, args) => {
    const review = await ctx.db.get('aiReviews', args.reviewId)
    if (!review) {
      throw new Error('Review not found')
    }
    if (review.status !== 'failed') {
      throw new Error('Only failed reviews can be retried')
    }

    const crawl = await ctx.db
      .query('crawlResults')
      .withIndex('by_evaluationId', (q) =>
        q.eq('evaluationId', review.evaluationId),
      )
      .unique()
    if (!crawl) {
      throw new Error(
        'No crawl data for this evaluation. Submit the product URL again to re-crawl.',
      )
    }

    await ctx.db.replace('aiReviews', args.reviewId, {
      evaluationId: review.evaluationId,
      model: review.model,
      status: 'pending',
    })

    await ctx.db.patch('evaluations', review.evaluationId, {
      status: 'evaluating',
    })

    const evaluation = await ctx.db.get('evaluations', review.evaluationId)
    if (evaluation?.submissionKind === 'photo') {
      await ctx.scheduler.runAfter(0, internal.pipeline.runPhotoVisionReview, {
        evaluationId: review.evaluationId,
        reviewId: args.reviewId,
      })
    } else {
      await ctx.scheduler.runAfter(0, internal.pipeline.runSingleReview, {
        evaluationId: review.evaluationId,
        reviewId: args.reviewId,
        model: review.model,
      })
    }
  },
})

export const get = query({
  args: {
    evaluationId: v.id('evaluations'),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get('evaluations', args.evaluationId)
  },
})

export const list = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 20
    return await ctx.db.query('evaluations').order('desc').take(limit)
  },
})

/** Evaluations newest-first with optional crawl thumbnail (first scraped image). */
export const listWithThumbnails = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const capped = Math.min(Math.max(args.limit ?? 48, 1), 100)
    const evaluations = await ctx.db
      .query('evaluations')
      .order('desc')
      .take(capped)

    const items = []
    for (const evaluation of evaluations) {
      const crawl = await ctx.db
        .query('crawlResults')
        .withIndex('by_evaluationId', (q) =>
          q.eq('evaluationId', evaluation._id),
        )
        .unique()

      let thumbnailUrl: string | undefined
      if (evaluation.photoStorageId) {
        thumbnailUrl = await resolvePhotoImageUrl(ctx, evaluation.photoStorageId)
      } else {
        const images = crawl?.images
        thumbnailUrl =
          images !== undefined && images.length > 0 ? images[0] : undefined
      }

      items.push({
        _id: evaluation._id,
        _creationTime: evaluation._creationTime,
        url: evaluation.url,
        status: evaluation.status,
        submissionKind: evaluation.submissionKind ?? 'listing',
        thumbnailUrl,
        listingTitle: crawl?.title,
      })
    }
    return items
  },
})

export const getCrawlResult = query({
  args: {
    evaluationId: v.id('evaluations'),
  },
  handler: async (ctx, args) => {
    const crawl = await ctx.db
      .query('crawlResults')
      .withIndex('by_evaluationId', (q) =>
        q.eq('evaluationId', args.evaluationId),
      )
      .unique()

    if (!crawl) return null

    const evaluation = await ctx.db.get('evaluations', args.evaluationId)
    const photoUrl = await resolvePhotoImageUrl(
      ctx,
      evaluation?.photoStorageId,
    )
    if (photoUrl) {
      return { ...crawl, images: [photoUrl] }
    }
    return crawl
  },
})

export const getReviews = query({
  args: {
    evaluationId: v.id('evaluations'),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('aiReviews')
      .withIndex('by_evaluationId', (q) =>
        q.eq('evaluationId', args.evaluationId),
      )
      .take(20)
  },
})
