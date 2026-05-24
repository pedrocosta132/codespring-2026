import { v } from 'convex/values'
import { internalAction, internalQuery } from './_generated/server'
import { internal } from './_generated/api'
import { scrapeUrl } from './firecrawl'
import {
  classifyUrlAsProductListing,
  NOT_A_PRODUCT_LISTING_MESSAGE,
  reviewProductFromPhoto,
  reviewProductListing,
  toConvexPhotoReviewFields,
  toConvexReviewFields,
} from './openrouter'

const PHOTO_MODEL = 'gemini-photo' as const

/**
 * One `aiReviews` row per entry — cheap paid tiers (avoid `:free` rate caps).
 * Keys must exist in `MODEL_MAP` (`openrouter.ts`).
 */
const AI_MODELS = [
  'gemini-flash-lite',
  'gpt-4o-mini',
  'deepseek-v3',
] as const

export const startCrawl = internalAction({
  args: {
    evaluationId: v.id('evaluations'),
  },
  handler: async (ctx, args) => {
    await ctx.runMutation(internal.crawl.updateEvaluationStatus, {
      evaluationId: args.evaluationId,
      status: 'crawling',
    })

    try {
      const evaluation = await ctx.runQuery(
        internal.pipeline.getEvaluation,
        { evaluationId: args.evaluationId },
      )
      if (!evaluation) {
        throw new Error('Evaluation not found')
      }

      const scraped = await scrapeUrl(evaluation.url)

      await ctx.runMutation(internal.crawl.saveCrawlResult, {
        evaluationId: args.evaluationId,
        url: evaluation.url,
        title: scraped.title,
        description: scraped.description,
        images: scraped.images.length > 0 ? scraped.images : undefined,
        rawContent: scraped.markdown,
        sourceWebsite: scraped.sourceWebsite,
      })

      await ctx.scheduler.runAfter(0, internal.pipeline.gateListingOrStartReviews, {
        evaluationId: args.evaluationId,
      })
    } catch (error) {
      await ctx.runMutation(internal.crawl.updateEvaluationStatus, {
        evaluationId: args.evaluationId,
        status: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Crawl failed',
      })
    }
  },
})

/** After crawl: skip multi-model PDP analysis when the URL is clearly not a product page. */
export const gateListingOrStartReviews = internalAction({
  args: {
    evaluationId: v.id('evaluations'),
  },
  handler: async (ctx, args) => {
    try {
      const crawlResult = await ctx.runQuery(internal.pipeline.getCrawlResult, {
        evaluationId: args.evaluationId,
      })
      if (crawlResult) {
        const isProduct = await classifyUrlAsProductListing({
          url: crawlResult.url,
          title: crawlResult.title,
          description: crawlResult.description,
          rawContent: crawlResult.rawContent,
          sourceWebsite: crawlResult.sourceWebsite,
        })
        if (!isProduct) {
          await ctx.runMutation(internal.reviews.finalizeNonProductListing, {
            evaluationId: args.evaluationId,
            message: NOT_A_PRODUCT_LISTING_MESSAGE,
          })
          return
        }
      }
    } catch {
      // If classification fails, continue with the normal review pipeline.
    }

    await ctx.scheduler.runAfter(0, internal.pipeline.startReviews, {
      evaluationId: args.evaluationId,
    })
  },
})

export const startReviews = internalAction({
  args: {
    evaluationId: v.id('evaluations'),
  },
  handler: async (ctx, args) => {
    await ctx.runMutation(internal.crawl.updateEvaluationStatus, {
      evaluationId: args.evaluationId,
      status: 'evaluating',
    })

    for (const model of AI_MODELS) {
      const reviewId = await ctx.runMutation(
        internal.reviews.createPendingReview,
        {
          evaluationId: args.evaluationId,
          model,
        },
      )

      await ctx.scheduler.runAfter(0, internal.pipeline.runSingleReview, {
        evaluationId: args.evaluationId,
        reviewId,
        model,
      })
    }
  },
})

export const runSingleReview = internalAction({
  args: {
    evaluationId: v.id('evaluations'),
    reviewId: v.id('aiReviews'),
    model: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.runMutation(internal.reviews.updateReview, {
      reviewId: args.reviewId,
      status: 'processing',
    })

    try {
      const evaluation = await ctx.runQuery(internal.pipeline.getEvaluation, {
        evaluationId: args.evaluationId,
      })
      if (!evaluation) {
        throw new Error('Evaluation not found')
      }

      const crawlResult = await ctx.runQuery(internal.pipeline.getCrawlResult, {
        evaluationId: args.evaluationId,
      })
      if (!crawlResult) {
        throw new Error('Crawl result not found for this evaluation')
      }

      const review = await reviewProductListing(args.model, {
        url: crawlResult.url,
        title: crawlResult.title,
        description: crawlResult.description,
        rawContent: crawlResult.rawContent,
        sourceWebsite: crawlResult.sourceWebsite,
        images: crawlResult.images,
        alternativesPaste: evaluation.alternativesPaste,
        chatTranscript: evaluation.chatTranscriptPaste,
      })

      const fields = toConvexReviewFields(review)

      await ctx.runMutation(internal.reviews.updateReview, {
        reviewId: args.reviewId,
        status: 'completed',
        ...fields,
      })
    } catch (error) {
      await ctx.runMutation(internal.reviews.updateReview, {
        reviewId: args.reviewId,
        status: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Review failed',
      })
    }

    await ctx.runMutation(internal.reviews.checkAllComplete, {
      evaluationId: args.evaluationId,
    })
  },
})

export const getEvaluation = internalQuery({
  args: {
    evaluationId: v.id('evaluations'),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get('evaluations', args.evaluationId)
  },
})

export const startPhotoReview = internalAction({
  args: {
    evaluationId: v.id('evaluations'),
  },
  handler: async (ctx, args) => {
    await ctx.runMutation(internal.crawl.updateEvaluationStatus, {
      evaluationId: args.evaluationId,
      status: 'evaluating',
    })

    const reviewId = await ctx.runMutation(
      internal.reviews.createPendingReview,
      {
        evaluationId: args.evaluationId,
        model: PHOTO_MODEL,
      },
    )

    await ctx.scheduler.runAfter(0, internal.pipeline.runPhotoVisionReview, {
      evaluationId: args.evaluationId,
      reviewId,
    })
  },
})

export const runPhotoVisionReview = internalAction({
  args: {
    evaluationId: v.id('evaluations'),
    reviewId: v.id('aiReviews'),
  },
  handler: async (ctx, args) => {
    await ctx.runMutation(internal.reviews.updateReview, {
      reviewId: args.reviewId,
      status: 'processing',
    })

    try {
      const evaluation = await ctx.runQuery(internal.pipeline.getEvaluation, {
        evaluationId: args.evaluationId,
      })
      if (!evaluation?.photoStorageId) {
        throw new Error('Photo storage not found for this evaluation')
      }

      const photoUrl = await ctx.runQuery(internal.pipeline.getPhotoUrl, {
        storageId: evaluation.photoStorageId,
      })
      if (!photoUrl) {
        throw new Error('Could not resolve photo URL from storage')
      }

      const imageRes = await fetch(photoUrl)
      if (!imageRes.ok) {
        throw new Error(`Failed to fetch photo (${imageRes.status})`)
      }

      const contentType =
        imageRes.headers.get('content-type') ?? 'image/jpeg'
      const mimeType = contentType.split(';')[0]?.trim() || 'image/jpeg'
      const buffer = await imageRes.arrayBuffer()
      const bytes = new Uint8Array(buffer)
      let binary = ''
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]!)
      }
      const base64 = btoa(binary)

      const review = await reviewProductFromPhoto(base64, mimeType)
      const fields = toConvexPhotoReviewFields(review)

      await ctx.runMutation(internal.reviews.updateReview, {
        reviewId: args.reviewId,
        status: 'completed',
        ...fields,
      })

      if (review.identified_product) {
        await ctx.runMutation(internal.crawl.patchCrawlTitle, {
          evaluationId: args.evaluationId,
          title: review.identified_product,
        })
      }
    } catch (error) {
      await ctx.runMutation(internal.reviews.updateReview, {
        reviewId: args.reviewId,
        status: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Review failed',
      })
    }

    await ctx.runMutation(internal.reviews.checkAllComplete, {
      evaluationId: args.evaluationId,
    })
  },
})

export const getPhotoUrl = internalQuery({
  args: {
    storageId: v.id('_storage'),
  },
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.storageId)
  },
})

export const getCrawlResult = internalQuery({
  args: {
    evaluationId: v.id('evaluations'),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('crawlResults')
      .withIndex('by_evaluationId', (q) =>
        q.eq('evaluationId', args.evaluationId),
      )
      .unique()
  },
})
