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
    bullets: ['Pedro Costa - Frontend Engineer @ CRON Studio'],
  },
  {
    title: 'The problem',
    subtitle: "We don't know what we don't know",
    bullets: [
      'Product info is either too much or too little.',
      'Negotiation power: "Can this really go any lower?"',
      "What's the right question to ask?",
    ],
  },
  {
    title: 'The solution',
    subtitle: 'Power to the buyer',
    bullets: [
      'AI !!!!!',
      'Crawl the product page → normalize title, bullets, markdown, media URLs.',
      'Run buyer-focused models in parallel → claims, risks, comparison table.',
      'Ship a one-page readiness report teammates can skim in under a minute.',
    ],
  },
  {
    title: 'The market',
    subtitle: 'Where the $ is at',
    bullets: [
      '~$Xm cross-border SKU checks annually (assume B2C + SMB procurement).',
      'AI-native shopping assistants exploding; PDP truth layer is underserved.',
      'Beachhead: power buyers on resale + marketplace arbitrage desks.',
    ],
  },
  {
    title: 'Competitors',
    subtitle: 'What are people doing now?',
    bullets: [
      'Chrome extensions flag basic trust signals — no structured dossier.',
      'Price trackers miss seller refusal + claim consistency.',
      'Generic LLM chats hallucinate PDP facts without crawl-backed citations.',
    ],
  },
  {
    title: 'Progress',
    subtitle: 'Development status snapshot',
    bullets: [
      'Milestone A: Product information ingest ✅',
      'Milestone B: multi-model evaluations + realtime UI ✅',
      'Milestone C: Photo evaluation ✅',
      'Milestone D: Auth, metering, prompt engineering',
      '...: Hardened failure modes + shareable permalink reports + better AI models',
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
