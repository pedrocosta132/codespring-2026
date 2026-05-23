import { v } from 'convex/values'
import { internalMutation } from './_generated/server'
import { evaluationStatus } from './schema'

export const updateEvaluationStatus = internalMutation({
  args: {
    evaluationId: v.id('evaluations'),
    status: evaluationStatus,
    errorMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const fields: Record<string, unknown> = { status: args.status }
    if (args.errorMessage !== undefined) {
      fields.errorMessage = args.errorMessage
    }
    await ctx.db.patch('evaluations', args.evaluationId, fields)
  },
})

export const PHOTO_EVALUATION_URL = 'https://pressu.app/photo-evaluation'

export const savePhotoIngest = internalMutation({
  args: {
    evaluationId: v.id('evaluations'),
    photoStorageId: v.id('_storage'),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert('crawlResults', {
      evaluationId: args.evaluationId,
      url: PHOTO_EVALUATION_URL,
      title: 'Photo capture',
      rawContent:
        'User-submitted webcam photo. No listing page was scraped.',
    })
    await ctx.db.patch('evaluations', args.evaluationId, {
      photoStorageId: args.photoStorageId,
      status: 'evaluating' as const,
    })
  },
})

export const patchCrawlTitle = internalMutation({
  args: {
    evaluationId: v.id('evaluations'),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const crawl = await ctx.db
      .query('crawlResults')
      .withIndex('by_evaluationId', (q) =>
        q.eq('evaluationId', args.evaluationId),
      )
      .unique()
    if (crawl) {
      await ctx.db.patch('crawlResults', crawl._id, { title: args.title })
    }
  },
})

export const saveCrawlResult = internalMutation({
  args: {
    evaluationId: v.id('evaluations'),
    url: v.string(),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    images: v.optional(v.array(v.string())),
    rawContent: v.string(),
    sourceWebsite: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert('crawlResults', args)
    await ctx.db.patch('evaluations', args.evaluationId, {
      status: 'crawled' as const,
    })
  },
})
