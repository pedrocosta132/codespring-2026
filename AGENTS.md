# Pressu

## Overview

Pressu is a website that evaluates **product listing URLs from any vendor or marketplace**, or **a webcam photo** of a physical product. A user submits a link (and optionally pasted alternatives or seller chat), or captures a photo from the hero; AI analyzes the input with a structured buyer-focused report in English.

## Tech Stack

- **Frontend**: TanStack Start, TanStack Router, React 19, Tailwind CSS
- **Backend**: Convex (real-time database, serverless functions)
- **Build**: Vite

## Architecture & Flow

1. **User submits a URL** — A product listing link from any e-commerce site or vendor PDP
2. **Optional context** — User may paste similar listings (for comparison) and/or a seller chat transcript (for refusal-pattern analysis)
3. **Crawler extracts data** — Firecrawl scrapes the page (title, description, images as URLs, raw markdown)
4. **Listing check** — A fast Gemini classify pass on the scraped text; if the page is clearly not a product PDP, the evaluation completes with one `listing-classifier` review (executive summary only) and the three-model run is skipped. On classifier failure, the normal PDP flow runs.
5. **AI evaluation** — OpenRouter produces structured JSON: claim checklist, risk flags, 3-way comparison table, buyer script, and a **buyer deal score** (0–100) with breakdown
6. **Live updates on the UI** — Convex reactive queries update as crawl and review complete

### Photo evaluation flow

1. **Take photo** (hero) — Webcam capture only (requires HTTPS or localhost); image uploaded to Convex file storage.
2. **No Firecrawl** — Synthetic `crawlResults` row holds the capture metadata; the image is served via fresh signed URLs from `photoStorageId`.
3. **Gemini-only** — One review via OpenRouter `gemini-photo` → `google/gemini-2.0-flash-001` with multimodal vision.
4. **Output** — Product identification plus new vs used market price bands (`photoPriceAnalysis` on `aiReviews`). Same progress/results routes as URL evaluations.

## Database Schema (Convex)

### Tables

- **evaluations** — Main record per submission. Tracks pipeline status (`pending` → `crawling` → `crawled` → `evaluating` → `completed` / `failed`; photo skips crawl and goes `pending` → `evaluating`). Optional `submissionKind` (`listing` | `photo`), `photoStorageId`, `alternativesPaste`, `chatTranscriptPaste`.
- **crawlResults** — Scraped listing data (title, description, image URLs, raw markdown). One-to-one with an evaluation. Photo evaluations use a placeholder row until the model updates the title.
- **aiReviews** — AI evaluation per model. Listing fields: `executiveSummary`, `claimChecklist`, `riskFlags`, `comparisonTable`, `buyerScript`, optional `buyerDealScore` / `buyerDealScoreBreakdown` / `buyerDealScoreRationale`. Photo fields: `photoPriceAnalysis` (identified product, new/used market bands, caveats). Listing-classifier and photo rows omit the numeric score.

### Key Design Decisions

- Each AI review is a separate document so Convex reactive queries update the UI as reviews complete.
- Status fields on evaluations and reviews enable granular progress tracking.
- No authentication or usage limits — anonymous submissions for demos.

## AI Output Sections

1. **Claim checklist** — “Listed says X → verify via Y”
2. **Risk flags** — Categories: vague specs, duplicate media, price vs market, seller refusal, other
3. **Comparison table** — Subject + 3 alternatives (`user_pasted` or `model_suggested`)
4. **Buyer script** — Messages to seller + return/policy checklist
5. **Buyer deal score (0–100)** — Five buckets of 0–20 each (must sum to 100). Calibrated so a typical average listing ≈ **50**; high scores are rare. Server enforces risk-flag band from `riskFlags.length`, caps buckets that conflict with flag categories (e.g. `vague_specs` → listing_information ≤ 8), and never inflates low model subscores.
   - **Risk flags band**: 0 flags → 20; 1 → 15; 2 → 10; 3+ → 0
   - **Listing information**, **verification load**, **comparison & pricing**, **buyer preparedness** — see prompt in `openrouter.ts`
   - Shown on model tabs, report panel, and evaluation list (mean of models)

## Project Structure

```
src/                    # Frontend (TanStack Start)
  routes/               # TanStack Router files — wire routes only; compose layouts + sections
    index.tsx           # Landing
    evaluate/
      $evaluationId/
        progress.tsx    # Loading while crawl + AI run
        results.tsx     # Crawl data + AI report
  components/
    sections/           # Page sections (data hooks, memoized where useful); PascalCase filenames
    common/             # Layouts, cards, labels, shared UI; PascalCase filenames
    ui/                 # shadcn primitives (lowercase filenames)
convex/
  schema.ts
  evaluations.ts        # Public submit/queries
  crawl.ts              # Internal crawl mutations
  reviews.ts            # Internal review mutations
  pipeline.ts           # Crawl → listing gate → review orchestration
  firecrawl.ts          # Firecrawl scrape client
  openrouter.ts         # OpenRouter listing classifier, PDP review JSON (+ photo vision)
```

Photo UI: `PhotoCaptureDialog`, `PhotoAiReviewBody` in `src/components/common/`.

## Development

```bash
npm run dev             # Starts both Convex and Vite dev servers
```

### Firecrawl (crawling)

Product pages are scraped with [Firecrawl](https://www.firecrawl.dev/) (`v2/scrape`). Set on your Convex deployment:

```bash
npx convex env set FIRECRAWL_API_KEY fc-your-api-key
```

See `.env.example` for a checklist.

### OpenRouter (AI evaluations)

After crawling, each evaluation runs **three reviews in parallel** (different cheap paid models via [OpenRouter](https://openrouter.ai/)): `gemini-flash-lite`, `gpt-4o-mini`, and `deepseek-v3`. Crawl output (URL, title, description, image URL list, markdown — **images are not sent as pixels**) plus optional user pastes are passed to each model.

- **`convex/openrouter.ts`** — `reviewProductListing()`; **`MODEL_MAP`** for model IDs; **`AI_MODELS`** in `pipeline.ts` picks which keys run.
- Output is English structured JSON mapped to Convex `aiReviews` fields.

```bash
npx convex env set OPENROUTER_API_KEY sk-or-v1-your-key
```

Get keys from [OpenRouter → Keys](https://openrouter.ai/keys).

**Photo evaluations** use only `gemini-photo` (`google/gemini-2.0-flash-001`) via `reviewProductFromPhoto()` in `convex/openrouter.ts`, scheduled from `internal.pipeline.startPhotoReview`.
