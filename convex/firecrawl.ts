const FIRECRAWL_API_URL = 'https://api.firecrawl.dev/v2/scrape'

export type FirecrawlScrapeResult = {
  markdown: string
  title?: string
  description?: string
  images: Array<string>
  sourceWebsite?: string
}

function firstString(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim())
    return value[0].trim()
  return undefined
}

function hostnameFromUrl(url: string): string | undefined {
  try {
    return new URL(url).hostname
  } catch {
    return undefined
  }
}

/** Longest-edge threshold (px). URLs that encode a smaller render size are dropped when larger options exist. */
const LOW_RES_MAX_EDGE = 80

/**
 * Best-effort: return true only when the URL itself encodes a confidently tiny render size.
 * Unknown / undecodable URLs are treated as *not* low-res so we don't over-prune CDN URLs.
 */
function isConfidentVeryLowResFromUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed.toLowerCase().startsWith('http')) return false

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return false
  }

  const blob = `${parsed.pathname}${parsed.search}`.toLowerCase()

  // Amazon image size tokens, e.g. ._AC_UL320_SR320,320_. ._AC_SL1500_.
  const amazonRe = /[._-]ac_(?:sl|ul|sx|sy|sr)(\d{2,5})/gi
  let amazonMaxEdge = 0
  for (const m of blob.matchAll(amazonRe)) {
    const idx = m.index ?? 0
    const n = parseInt(m[1], 10)
    if (!Number.isNaN(n)) amazonMaxEdge = Math.max(amazonMaxEdge, n)
    const after = blob.slice(idx + m[0].length)
    const comma = after.match(/^,(\d{2,5})\b/)
    if (comma) {
      const n2 = parseInt(comma[1], 10)
      if (!Number.isNaN(n2)) amazonMaxEdge = Math.max(amazonMaxEdge, n2)
    }
  }
  if (amazonMaxEdge > 0 && amazonMaxEdge < LOW_RES_MAX_EDGE) {
    return true
  }

  // wxh in path or query string (common CDNs), e.g. /300x400/, image_80x80.png, ?w=96&h=96
  const dimPairRe = /(?:^|[^\d.])(\d{2,4})x(\d{2,4})(?:[^\d.]|$)/gi
  let inferredMaxEdge = 0
  let dimPairSeen = false
  for (const m of blob.matchAll(dimPairRe)) {
    const w = parseInt(m[1], 10)
    const h = parseInt(m[2], 10)
    if (w >= 16 && w <= 8192 && h >= 16 && h <= 8192) {
      dimPairSeen = true
      inferredMaxEdge = Math.max(inferredMaxEdge, w, h)
    }
  }
  if (dimPairSeen && inferredMaxEdge < LOW_RES_MAX_EDGE) {
    return true
  }

  const qw = parsed.searchParams.get('w') ?? parsed.searchParams.get('width')
  const qh = parsed.searchParams.get('h') ?? parsed.searchParams.get('height')
  if (qw !== null && qw.trim() !== '') {
    const w = parseInt(qw, 10)
    if (!Number.isNaN(w)) {
      if (qh !== null && qh.trim() !== '') {
        const h = parseInt(qh, 10)
        if (!Number.isNaN(h) && Math.max(w, h) < LOW_RES_MAX_EDGE) {
          return true
        }
      } else if (w < LOW_RES_MAX_EDGE) {
        // Single-parameter resize (e.g. ?w=64) — assume that's the longest edge budget.
        return true
      }
    }
  } else if (qh !== null && qh.trim() !== '') {
    const h = parseInt(qh, 10)
    if (!Number.isNaN(h) && h < LOW_RES_MAX_EDGE) {
      return true
    }
  }

  return false
}

/** Drop URLs that encode very small renders when at least one other URL does not. */
function dropVeryLowResImageUrls(urls: Array<string>): Array<string> {
  const deduped: Array<string> = []
  const seen = new Set<string>()
  for (const u of urls) {
    if (typeof u !== 'string' || u.length === 0) continue
    if (seen.has(u)) continue
    seen.add(u)
    deduped.push(u)
  }

  if (deduped.length === 0) return deduped

  const lowFlags = deduped.map(isConfidentVeryLowResFromUrl)
  const lowCount = lowFlags.filter(Boolean).length
  if (lowCount === deduped.length) {
    return deduped
  }

  return deduped.filter((_, i) => !lowFlags[i])
}

/**
 * Scrapes a URL via Firecrawl v2 and returns markdown + metadata for product listing pages.
 * Requires `FIRECRAWL_API_KEY` on the Convex deployment (set via `npx convex env set`).
 */
export async function scrapeUrl(url: string): Promise<FirecrawlScrapeResult> {
  const apiKey = process.env.FIRECRAWL_API_KEY
  if (!apiKey) {
    throw new Error(
      'FIRECRAWL_API_KEY is not set. Run: npx convex env set FIRECRAWL_API_KEY <your-key>',
    )
  }

  const res = await fetch(FIRECRAWL_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      url,
      formats: ['markdown', 'images'],
      onlyMainContent: true,
    }),
  })

  const json = (await res.json()) as {
    success?: boolean
    error?: string
    data?: {
      markdown?: string
      html?: string | null
      images?: Array<string>
      metadata?: Record<string, unknown>
    }
  }

  if (!res.ok) {
    const msg = json.error ?? `Firecrawl request failed (${res.status})`
    throw new Error(msg)
  }

  if (json.success === false) {
    throw new Error(json.error ?? 'Firecrawl scrape failed')
  }

  const data = json.data
  if (!data) {
    throw new Error('Firecrawl returned no data')
  }

  const md = data.markdown?.trim() ?? ''
  const raw =
    md ||
    (typeof data.html === 'string' ? data.html : '') ||
    '(No text content returned)'

  const meta = data.metadata ?? {}
  const title = firstString(meta.title) ?? firstString(meta.ogTitle)
  const description =
    firstString(meta.description) ?? firstString(meta.ogDescription)

  const rawImages: Array<string> = Array.isArray(data.images)
    ? data.images.filter(
        (u): u is string => typeof u === 'string' && u.length > 0,
      )
    : []
  const images = dropVeryLowResImageUrls(rawImages)

  return {
    markdown: raw,
    title,
    description,
    images,
    sourceWebsite: hostnameFromUrl(url),
  }
}
