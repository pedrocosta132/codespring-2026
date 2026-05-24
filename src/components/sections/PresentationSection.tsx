import * as React from 'react'
import {
  PresentationDeck,
  type SlideSpec,
} from '~/components/common/PresentationDeck'

const SLIDES: Array<SlideSpec> = [
  {
    variant: 'cover',
    title: 'Pressu',
    subtitle: 'CodeSpring 2026',
    bullets: [],
  },
  {
    title: 'The team',
    subtitle: 'The one(s) who made it happen',
    bullets: ['Pedro Costa — Frontend Engineer @ CRON Studio'],
  },
  {
    title: 'The problem',
    subtitle: "We don't know what we don't know",
    bullets: [
      'Listings overwhelm with detail yet hide what matters — specs blur, claims conflict, intent is fuzzy.',
      'Fair price and leverage stay opaque — “How low can this go?” is a blind guess without comps or refusal patterns.',
      'Teams fall back on gut feel or pasted chat prompts — not a repeatable, evidence-backed question list.',
    ],
  },
  {
    title: 'The solution',
    subtitle: 'Power to the buyer',
    bullets: [
      'Turn any PDP link (or product photo) into a structured dossier grounded in scraped page facts.',
      'Normalize title, copy, bullets, markdown, and media URLs grounded in scraped text—not unseen image pixels.',
      'Fan out multiple buyer-aligned models → claim checklist, risk flags, 3-way comparison, talking points.',
      'Deliver a skim-friendly one-pager teammates can trust in well under a minute.',
    ],
  },
  {
    title: 'The market',
    subtitle: 'Where the $ is at',
    bullets: [
      'Massive annual SKU-review workload spans shopper carts and SMB procurement, yet desks still settle for vibes.',
      'Shopping copilots are everywhere; PDP truth extraction and claim-vs-copy reconciliation remain wide open.',
      'Beachhead with resale desks and marketplace arbitrage teams who audit every ambiguous inbound listing.',
    ],
  },
  {
    title: 'Competitors',
    subtitle: 'What are people doing now?',
    bullets: [
      'Trust badges and extensions signal surface cues, not structured proof tying slogans back to scraped specs.',
      'Retail price trackers omit refusal tells and inconsistencies between glossy headlines versus buried specs.',
      'Chat-only copilots improvise PDP recall; scraped payloads anchor talking points to the actual listing.',
    ],
  },
  {
    title: 'Progress',
    subtitle: 'Development status snapshot',
    bullets: [
      'Milestone A: Product information ingest ✅',
      'Milestone B: Multi-model evaluations + realtime UI ✅',
      'Milestone C: Photo evaluation ✅',
      'Milestone D: Auth, metering, prompt engineering — in flight.',
      'Next: hardened failure modes, shareable permalink reports, sharper models.',
    ],
  },
  {
    title: 'DEMO',
    bullets: [],
  },
]

export const PresentationSection = React.memo(function PresentationSection() {
  return <PresentationDeck slides={SLIDES} headerLabel="Presentation" />
})
