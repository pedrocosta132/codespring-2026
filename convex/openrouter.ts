const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions'

/** OpenRouter model IDs. Use `AI_MODELS` in pipeline.ts to pick which keys run. */
export const MODEL_MAP: Record<string, string> = {
  'gemini-flash-lite': 'google/gemini-2.0-flash-lite-001',
  /** Cheap OpenAI tier; strong at following JSON schema. */
  'gpt-4o-mini': 'openai/gpt-4o-mini',
  /** Fast, low-cost Anthropic tier for structured extraction. */
  'claude-3-5-haiku': 'anthropic/claude-3.5-haiku',
  /** Cheap tier; reliable JSON via OpenRouter; alternative when Anthropic limits bite. */
  'deepseek-v3': 'deepseek/deepseek-chat-v3-0324',
  'gpt-4o': 'openai/gpt-4o',
  'claude-sonnet': 'anthropic/claude-sonnet-4',
  'gemini-pro': 'google/gemini-2.0-flash-001',
  /** Webcam photo vision + price analysis (Gemini-only for photo flow). */
  'gemini-photo': 'google/gemini-2.0-flash-001',
  'free-llama': 'meta-llama/llama-3.3-70b-instruct:free',
  'free-gemma': 'google/gemma-3-12b-it:free',
  'free-mistral': 'mistralai/mistral-small-3.1-24b-instruct:free',
}

export type RiskFlagCategory =
  | 'vague_specs'
  | 'duplicate_media'
  | 'price_vs_market'
  | 'seller_refusal'
  | 'other'

export type ComparisonSource = 'user_pasted' | 'model_suggested'

export type ProductListingReview = {
  executive_summary: string
  claim_checklist: Array<{ listed: string; verify_via: string }>
  risk_flags: Array<{ category: RiskFlagCategory; explanation: string }>
  comparison_table: {
    subject: string
    comparisons: Array<{
      title: string
      notes_or_url?: string
      estimated_price_band?: string
      differentiators?: string
      source: ComparisonSource
    }>
  }
  buyer_script: {
    seller_messages: Array<string>
    return_policy_checklist: Array<string>
  }
}

/** Shown when the URL is classified as not a product listing page. */
export const NOT_A_PRODUCT_LISTING_MESSAGE =
  "This isn't a product listing."

const LISTING_CLASSIFIER_PROMPT = `You classify scraped webpage content.

Return true ONLY if this is essentially a single product detail / listing page (something a buyer could evaluate as one purchasable item — marketplace PDP, vendor product page, classified ad focused on one item).

Return false for homepages, blogs, news, wikis, forums, generic landing pages, search/category grids without one clear focal product, login walls with no product, or pages that are not about selling one specific item.

Respond ONLY with JSON using EXACTLY this shape (no markdown):
{"is_product_listing": true or false}`

function buildClassificationUserContent(input: {
  url: string
  title?: string
  description?: string
  rawContent: string
  sourceWebsite?: string
}): string {
  const parts: Array<string> = []
  parts.push(`URL: ${input.url}`)
  if (input.sourceWebsite) parts.push(`Site hint: ${input.sourceWebsite}`)
  if (input.title) parts.push(`Title: ${input.title}`)
  if (input.description) parts.push(`Description: ${input.description}`)
  parts.push('')
  parts.push('--- Page excerpt (markdown) ---')
  parts.push(input.rawContent.slice(0, 12_000))
  return parts.join('\n')
}

/**
 * Lightweight check after crawl to avoid running full evaluations on non-PDPs.
 * On ambiguity or failure, callers should assume it is a product listing.
 */
export async function classifyUrlAsProductListing(input: {
  url: string
  title?: string
  description?: string
  rawContent: string
  sourceWebsite?: string
}): Promise<boolean> {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    throw new Error(
      'OPENROUTER_API_KEY is not set. Run: npx convex env set OPENROUTER_API_KEY <your-key>',
    )
  }

  const routerModel = MODEL_MAP['gemini-flash-lite']

  const res = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: routerModel,
      messages: [
        { role: 'system', content: LISTING_CLASSIFIER_PROMPT },
        {
          role: 'user',
          content: buildClassificationUserContent(input),
        },
      ],
      temperature: 0.2,
      response_format: { type: 'json_object' },
    }),
  })

  if (!res.ok) {
    const body = await res.text()
    throw new Error(
      `OpenRouter classify failed (${res.status}): ${body.slice(0, 400)}`,
    )
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
    error?: { message?: string }
  }

  if (json.error) {
    throw new Error(
      `OpenRouter error: ${json.error.message ?? 'Unknown error'}`,
    )
  }

  const content = json.choices?.[0]?.message?.content
  if (!content) {
    throw new Error('OpenRouter classify returned empty content')
  }

  const parsed = JSON.parse(content) as Record<string, unknown>
  const flag =
    parsed.is_product_listing ??
    parsed.isProductListing

  if (typeof flag === 'boolean') return flag
  if (flag === 'false') return false
  return true
}

const SYSTEM_PROMPT = `You are a skeptical e-commerce and procurement analyst. You receive scraped content from a product listing page on any marketplace or vendor site. Produce a structured, rigorous, buyer-focused evaluation in English.

Your job:
1. Claim checklist — For each important listing claim, state what the listing says and how a buyer should verify it (tests, specs to request, third-party checks, receipts, serial numbers, etc.). Format: "Listed says X → verify via Y".
2. Risk flags — Flag concrete risks when evidence supports them:
   - vague_specs: ambiguous, missing, or marketing-only specifications
   - duplicate_media: suspicious image reuse (repeated URLs, stock-photo patterns, filename duplicates in the provided image URL list)
   - price_vs_market: price seems unrealistic vs plausible market; state uncertainty (you do not have live web search)
   - seller_refusal: deflection, refusal, or evasion patterns in the chat transcript when provided
   - other: other material risks
3. Comparison table — Compare the subject listing to exactly 3 alternatives. Prefer items from the user's pasted alternatives when provided (source: user_pasted). Otherwise suggest plausible substitutes with clear disclaimers (source: model_suggested). Include subject label and 3 comparison rows with title, optional notes_or_url, optional estimated_price_band, optional differentiators, and source.
4. Buyer script — Ready-to-send messages to ask the seller, plus a return/warranty/policy checklist grounded in what the listing actually states.

Rules:
- Be objective; do not invent specs not implied by the content.
- When chat transcript is absent, do not invent seller_refusal flags.
- Image analysis is URL/metadata only (no pixel vision).
- All text in English.

Respond ONLY with a JSON object using EXACTLY these snake_case keys:
- "executive_summary": string (1-3 sentences)
- "claim_checklist": array of { "listed": string, "verify_via": string } (3-8 items)
- "risk_flags": array of { "category": "vague_specs"|"duplicate_media"|"price_vs_market"|"seller_refusal"|"other", "explanation": string }
- "comparison_table": { "subject": string, "comparisons": array of exactly 3 objects with "title", optional "notes_or_url", optional "estimated_price_band", optional "differentiators", "source": "user_pasted"|"model_suggested" }
- "buyer_script": { "seller_messages": string[], "return_policy_checklist": string[] }

No markdown, no commentary outside JSON.`

const RISK_CATEGORIES = new Set<RiskFlagCategory>([
  'vague_specs',
  'duplicate_media',
  'price_vs_market',
  'seller_refusal',
  'other',
])

const COMPARISON_SOURCES = new Set<ComparisonSource>([
  'user_pasted',
  'model_suggested',
])

function buildUserPrompt(input: {
  url: string
  title?: string
  description?: string
  rawContent: string
  sourceWebsite?: string
  images?: Array<string>
  alternativesPaste?: string
  chatTranscript?: string
}): string {
  const parts: Array<string> = []

  parts.push(`Product URL: ${input.url}`)
  if (input.sourceWebsite) parts.push(`Vendor/site: ${input.sourceWebsite}`)
  if (input.title) parts.push(`Title: ${input.title}`)
  if (input.description) parts.push(`Description: ${input.description}`)

  if (input.images && input.images.length > 0) {
    parts.push('')
    parts.push(`--- Image inventory (${input.images.length} URLs) ---`)
    for (const img of input.images.slice(0, 40)) {
      parts.push(img)
    }
    if (input.images.length > 40) {
      parts.push(`... and ${input.images.length - 40} more`)
    }
  }

  if (input.alternativesPaste?.trim()) {
    parts.push('')
    parts.push('--- User-pasted alternatives (prefer for comparison) ---')
    parts.push(input.alternativesPaste.trim().slice(0, 8_000))
  }

  if (input.chatTranscript?.trim()) {
    parts.push('')
    parts.push('--- Seller chat transcript ---')
    parts.push(input.chatTranscript.trim().slice(0, 8_000))
  }

  parts.push('')
  parts.push('--- Page content (markdown) ---')
  parts.push(input.rawContent.slice(0, 15_000))

  return parts.join('\n')
}

function normalizeReview(raw: unknown): ProductListingReview {
  const parsed = (raw ?? {}) as Record<string, unknown>

  let executive_summary = ''
  if (typeof parsed.executive_summary === 'string') {
    executive_summary = parsed.executive_summary.trim()
  }

  const claim_checklist: ProductListingReview['claim_checklist'] = []
  if (Array.isArray(parsed.claim_checklist)) {
    for (const item of parsed.claim_checklist.slice(0, 12)) {
      if (!item || typeof item !== 'object') continue
      const row = item as Record<string, unknown>
      const listed =
        typeof row.listed === 'string' ? row.listed.trim() : ''
      const verify_via =
        typeof row.verify_via === 'string'
          ? row.verify_via.trim()
          : typeof row.verifyVia === 'string'
            ? row.verifyVia.trim()
            : ''
      if (listed && verify_via) claim_checklist.push({ listed, verify_via })
    }
  }

  const risk_flags: ProductListingReview['risk_flags'] = []
  if (Array.isArray(parsed.risk_flags)) {
    for (const item of parsed.risk_flags.slice(0, 20)) {
      if (!item || typeof item !== 'object') continue
      const row = item as Record<string, unknown>
      const cat = row.category
      const category: RiskFlagCategory =
        typeof cat === 'string' && RISK_CATEGORIES.has(cat as RiskFlagCategory)
          ? (cat as RiskFlagCategory)
          : 'other'
      const explanation =
        typeof row.explanation === 'string' ? row.explanation.trim() : ''
      if (explanation) risk_flags.push({ category, explanation })
    }
  }

  const ctRaw = parsed.comparison_table
  const comparison_table: ProductListingReview['comparison_table'] = {
    subject: '',
    comparisons: [],
  }
  if (ctRaw && typeof ctRaw === 'object') {
    const ct = ctRaw as Record<string, unknown>
    if (typeof ct.subject === 'string') {
      comparison_table.subject = ct.subject.trim()
    }
    if (Array.isArray(ct.comparisons)) {
      for (const item of ct.comparisons.slice(0, 3)) {
        if (!item || typeof item !== 'object') continue
        const row = item as Record<string, unknown>
        const title = typeof row.title === 'string' ? row.title.trim() : ''
        if (!title) continue
        const src = row.source
        const source: ComparisonSource =
          typeof src === 'string' &&
          COMPARISON_SOURCES.has(src as ComparisonSource)
            ? (src as ComparisonSource)
            : 'model_suggested'
        comparison_table.comparisons.push({
          title,
          notes_or_url:
            typeof row.notes_or_url === 'string'
              ? row.notes_or_url.trim()
              : typeof row.notesOrUrl === 'string'
                ? row.notesOrUrl.trim()
                : undefined,
          estimated_price_band:
            typeof row.estimated_price_band === 'string'
              ? row.estimated_price_band.trim()
              : typeof row.estimatedPriceBand === 'string'
                ? row.estimatedPriceBand.trim()
                : undefined,
          differentiators:
            typeof row.differentiators === 'string'
              ? row.differentiators.trim()
              : undefined,
          source,
        })
      }
    }
  }
  if (!comparison_table.subject) {
    comparison_table.subject = 'Subject listing'
  }

  const buyer_script: ProductListingReview['buyer_script'] = {
    seller_messages: [],
    return_policy_checklist: [],
  }
  const bsRaw = parsed.buyer_script
  if (bsRaw && typeof bsRaw === 'object') {
    const bs = bsRaw as Record<string, unknown>
    if (Array.isArray(bs.seller_messages)) {
      buyer_script.seller_messages = bs.seller_messages
        .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
        .map((m) => m.trim())
        .slice(0, 15)
    } else if (Array.isArray(bs.sellerMessages)) {
      buyer_script.seller_messages = bs.sellerMessages
        .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
        .map((m) => m.trim())
        .slice(0, 15)
    }
    if (Array.isArray(bs.return_policy_checklist)) {
      buyer_script.return_policy_checklist = bs.return_policy_checklist
        .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
        .map((m) => m.trim())
        .slice(0, 20)
    } else if (Array.isArray(bs.returnPolicyChecklist)) {
      buyer_script.return_policy_checklist = bs.returnPolicyChecklist
        .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
        .map((m) => m.trim())
        .slice(0, 20)
    }
  }

  return {
    executive_summary,
    claim_checklist,
    risk_flags,
    comparison_table,
    buyer_script,
  }
}

export async function reviewProductListing(
  model: string,
  input: {
    url: string
    title?: string
    description?: string
    rawContent: string
    sourceWebsite?: string
    images?: Array<string>
    alternativesPaste?: string
    chatTranscript?: string
  },
): Promise<ProductListingReview> {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    throw new Error(
      'OPENROUTER_API_KEY is not set. Run: npx convex env set OPENROUTER_API_KEY <your-key>',
    )
  }

  const routerModel = MODEL_MAP[model] ?? model

  const res = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: routerModel,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildUserPrompt(input) },
      ],
      temperature: 0.4,
      response_format: { type: 'json_object' },
    }),
  })

  if (!res.ok) {
    const body = await res.text()
    throw new Error(
      `OpenRouter request failed (${res.status}): ${body.slice(0, 500)}`,
    )
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
    error?: { message?: string }
  }

  if (json.error) {
    throw new Error(
      `OpenRouter error: ${json.error.message ?? 'Unknown error'}`,
    )
  }

  const content = json.choices?.[0]?.message?.content
  if (!content) {
    throw new Error('OpenRouter returned an empty response')
  }

  const parsed = JSON.parse(content) as unknown
  return normalizeReview(parsed)
}

export type MarketPriceBand = {
  price_range: string
  currency_assumption: string
  notes?: string
}

export type PhotoProductReview = {
  executive_summary: string
  identified_product: string
  category_or_type?: string
  condition_guess?: string
  new_market: MarketPriceBand
  used_market: MarketPriceBand
  caveats: Array<string>
}

const PHOTO_SYSTEM_PROMPT = `You are a product identification and market-pricing analyst. You receive a photo of a physical product (often taken with a webcam). Your job is to:

1. Identify what the product likely is (brand, model, or best description if uncertain).
2. Estimate typical NEW retail market price bands (not a single exact price) based on your training knowledge.
3. Estimate typical USED / second-hand market price bands for comparable condition.
4. State clear caveats: you do not have live web search, prices vary by region/currency/condition, identification from a photo may be wrong.

Rules:
- Be objective; say when you are uncertain.
- Express ALL price estimates in euros (EUR). Use the € symbol in price_range strings (e.g. "€80–€120" or "80–120 EUR").
- Set currency_assumption to "EUR" for both new_market and used_market unless you have a strong reason to note a different display currency (still convert estimates to EUR).
- Use plausible price bands, not fake precision.
- All text in English.

Respond ONLY with a JSON object using EXACTLY these snake_case keys:
- "executive_summary": string (1-3 sentences headline)
- "identified_product": string (best label for what you see)
- "category_or_type": optional string
- "condition_guess": optional string (if visible wear/damage suggests used vs new)
- "new_market": { "price_range": string, "currency_assumption": string, optional "notes": string }
- "used_market": { "price_range": string, "currency_assumption": string, optional "notes": string }
- "caveats": string[] (2-6 items)

No markdown, no commentary outside JSON.`

function normalizeMarketBand(raw: unknown): MarketPriceBand {
  const row = (raw ?? {}) as Record<string, unknown>
  return {
    price_range:
      typeof row.price_range === 'string'
        ? row.price_range.trim()
        : typeof row.priceRange === 'string'
          ? row.priceRange.trim()
          : 'Unknown',
    currency_assumption:
      typeof row.currency_assumption === 'string'
        ? row.currency_assumption.trim()
        : typeof row.currencyAssumption === 'string'
          ? row.currencyAssumption.trim()
          : 'EUR',
    notes:
      typeof row.notes === 'string'
        ? row.notes.trim()
        : undefined,
  }
}

function normalizePhotoReview(raw: unknown): PhotoProductReview {
  const parsed = (raw ?? {}) as Record<string, unknown>

  let executive_summary = ''
  if (typeof parsed.executive_summary === 'string') {
    executive_summary = parsed.executive_summary.trim()
  }

  let identified_product = 'Unknown product'
  if (typeof parsed.identified_product === 'string') {
    identified_product = parsed.identified_product.trim() || identified_product
  } else if (typeof parsed.identifiedProduct === 'string') {
    identified_product = parsed.identifiedProduct.trim() || identified_product
  }

  const category_or_type =
    typeof parsed.category_or_type === 'string'
      ? parsed.category_or_type.trim()
      : typeof parsed.categoryOrType === 'string'
        ? parsed.categoryOrType.trim()
        : undefined

  const condition_guess =
    typeof parsed.condition_guess === 'string'
      ? parsed.condition_guess.trim()
      : typeof parsed.conditionGuess === 'string'
        ? parsed.conditionGuess.trim()
        : undefined

  const caveats: Array<string> = []
  if (Array.isArray(parsed.caveats)) {
    for (const item of parsed.caveats.slice(0, 8)) {
      if (typeof item === 'string' && item.trim()) caveats.push(item.trim())
    }
  }
  if (caveats.length === 0) {
    caveats.push(
      'Estimates are based on model knowledge, not live marketplace data.',
    )
  }

  return {
    executive_summary,
    identified_product,
    category_or_type,
    condition_guess,
    new_market: normalizeMarketBand(parsed.new_market ?? parsed.newMarket),
    used_market: normalizeMarketBand(parsed.used_market ?? parsed.usedMarket),
    caveats,
  }
}

export async function reviewProductFromPhoto(
  imageBase64: string,
  mimeType: string,
): Promise<PhotoProductReview> {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    throw new Error(
      'OPENROUTER_API_KEY is not set. Run: npx convex env set OPENROUTER_API_KEY <your-key>',
    )
  }

  const routerModel = MODEL_MAP['gemini-photo']
  const dataUrl = `data:${mimeType};base64,${imageBase64}`

  const res = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: routerModel,
      messages: [
        { role: 'system', content: PHOTO_SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Analyze this product photo. Identify the product and provide new vs used market price band estimates in euros (EUR).',
            },
            {
              type: 'image_url',
              image_url: { url: dataUrl },
            },
          ],
        },
      ],
      temperature: 0.4,
      response_format: { type: 'json_object' },
    }),
  })

  if (!res.ok) {
    const body = await res.text()
    throw new Error(
      `OpenRouter request failed (${res.status}): ${body.slice(0, 500)}`,
    )
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
    error?: { message?: string }
  }

  if (json.error) {
    throw new Error(
      `OpenRouter error: ${json.error.message ?? 'Unknown error'}`,
    )
  }

  const content = json.choices?.[0]?.message?.content
  if (!content) {
    throw new Error('OpenRouter returned an empty response')
  }

  const parsed = JSON.parse(content) as unknown
  return normalizePhotoReview(parsed)
}

export function toConvexPhotoReviewFields(review: PhotoProductReview) {
  return {
    executiveSummary: review.executive_summary || undefined,
    photoPriceAnalysis: {
      identifiedProduct: review.identified_product,
      categoryOrType: review.category_or_type,
      conditionGuess: review.condition_guess,
      newMarket: {
        priceRange: review.new_market.price_range,
        currencyAssumption: review.new_market.currency_assumption,
        notes: review.new_market.notes,
      },
      usedMarket: {
        priceRange: review.used_market.price_range,
        currencyAssumption: review.used_market.currency_assumption,
        notes: review.used_market.notes,
      },
      caveats: review.caveats,
    },
  }
}

/** Map API snake_case review to Convex document fields (camelCase). */
export function toConvexReviewFields(review: ProductListingReview) {
  return {
    executiveSummary: review.executive_summary || undefined,
    claimChecklist: review.claim_checklist.map((c) => ({
      listed: c.listed,
      verifyVia: c.verify_via,
    })),
    riskFlags: review.risk_flags.map((r) => ({
      category: r.category,
      explanation: r.explanation,
    })),
    comparisonTable: {
      subject: review.comparison_table.subject,
      comparisons: review.comparison_table.comparisons.map((c) => ({
        title: c.title,
        notesOrUrl: c.notes_or_url,
        estimatedPriceBand: c.estimated_price_band,
        differentiators: c.differentiators,
        source: c.source,
      })),
    },
    buyerScript: {
      sellerMessages: review.buyer_script.seller_messages,
      returnPolicyChecklist: review.buyer_script.return_policy_checklist,
    },
  }
}
