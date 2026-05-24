import { v } from 'convex/values'
import { internal } from './_generated/api'
import { PHOTO_EVALUATION_URL } from './crawl'
import { mutation, query } from './_generated/server'
import type { QueryCtx } from './_generated/server'
import type { Doc, Id } from './_generated/dataModel'

const MAX_PASTE_CHARS = 10_000
const SEARCH_NEEDLE_MAX_LEN = 200
/** Max evaluations scanned newest-first before giving up finding enough matches. */
const SEARCH_EVAL_SCAN_LIMIT = 300
/** Description length included in searchable text (descriptions may be enormous). */
const SEARCH_DESCRIPTION_CHARS = 1_600

async function crawlForEvaluation(
  ctx: QueryCtx,
  evaluationId: Id<'evaluations'>,
) {
  return await ctx.db
    .query('crawlResults')
    .withIndex('by_evaluationId', (q) => q.eq('evaluationId', evaluationId))
    .unique()
}

/** Lowercased searchable blob for substring / token filtering. */
function evaluationSearchHaystack(
  evaluation: Doc<'evaluations'>,
  crawl: Doc<'crawlResults'> | null,
): string {
  const parts = [evaluation.url]
  if (crawl !== null) {
    if (crawl.title) parts.push(crawl.title)
    if (crawl.description)
      parts.push(crawl.description.slice(0, SEARCH_DESCRIPTION_CHARS))
    parts.push(crawl.url)
    if (crawl.sourceWebsite) parts.push(crawl.sourceWebsite)
  }
  return parts.filter(Boolean).join('\n').toLowerCase()
}

function searchTermsNormalized(needle: string): ReadonlyArray<string> {
  return needle.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

function haystackMatchesTerms(
  haystack: string,
  terms: ReadonlyArray<string>,
): boolean {
  return terms.every((t) => haystack.includes(t))
}

async function thumbnailListItemForEvaluation(
  ctx: QueryCtx,
  evaluation: Doc<'evaluations'>,
  crawlPrefetched: Doc<'crawlResults'> | null | undefined,
): Promise<{
  _id: Id<'evaluations'>
  _creationTime: number
  url: string
  status: Doc<'evaluations'>['status']
  submissionKind: 'listing' | 'photo'
  thumbnailUrl?: string
  listingTitle?: string
  buyerDealScore?: number
}> {
  const crawl =
    crawlPrefetched !== undefined
      ? crawlPrefetched
      : await crawlForEvaluation(ctx, evaluation._id)

  let thumbnailUrl: string | undefined
  if (evaluation.photoStorageId) {
    thumbnailUrl = await resolvePhotoImageUrl(ctx, evaluation.photoStorageId)
  } else {
    const images = crawl?.images
    thumbnailUrl =
      images !== undefined && images.length > 0 ? images[0] : undefined
  }

  const reviews = await ctx.db
    .query('aiReviews')
    .withIndex('by_evaluationId', (q) => q.eq('evaluationId', evaluation._id))
    .take(20)

  const reviewScores = reviews
    .map((review) => review.buyerDealScore)
    .filter((score): score is number => score != null)

  const buyerDealScore =
    reviewScores.length > 0
      ? Math.round(
          reviewScores.reduce((sum, score) => sum + score, 0) /
            reviewScores.length,
        )
      : undefined

  return {
    _id: evaluation._id,
    _creationTime: evaluation._creationTime,
    url: evaluation.url,
    status: evaluation.status,
    submissionKind: evaluation.submissionKind ?? 'listing',
    thumbnailUrl,
    listingTitle: crawl?.title,
    buyerDealScore,
  }
}

async function resolvePhotoImageUrl(
  ctx: { storage: { getUrl: (id: Id<'_storage'>) => Promise<string | null> } },
  photoStorageId: Id<'_storage'> | undefined,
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
    /** Case-insensitive: every whitespace-separated token must appear somewhere in listing URL/title/description. */
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const capped = Math.min(Math.max(args.limit ?? 48, 1), 100)
    const rawNeedle =
      typeof args.search === 'string'
        ? args.search.trim().slice(0, SEARCH_NEEDLE_MAX_LEN)
        : ''

    const terms = searchTermsNormalized(rawNeedle)

    const items = []

    if (terms.length === 0) {
      const evaluations = await ctx.db
        .query('evaluations')
        .order('desc')
        .take(capped)

      for (const evaluation of evaluations) {
        items.push(
          await thumbnailListItemForEvaluation(ctx, evaluation, undefined),
        )
      }
      return items
    }

    let scanned = 0
    for await (const evaluation of ctx.db.query('evaluations').order('desc')) {
      if (items.length >= capped) break
      if (scanned >= SEARCH_EVAL_SCAN_LIMIT) break
      scanned += 1

      const crawl = await crawlForEvaluation(ctx, evaluation._id)
      const haystack = evaluationSearchHaystack(evaluation, crawl)
      if (!haystackMatchesTerms(haystack, terms)) continue

      items.push(await thumbnailListItemForEvaluation(ctx, evaluation, crawl))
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
    const photoUrl = await resolvePhotoImageUrl(ctx, evaluation?.photoStorageId)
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
