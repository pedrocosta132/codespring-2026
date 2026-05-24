import * as React from 'react'
import {
  PresentationDeck,
  type SlideSpec,
} from '~/components/common/PresentationDeck'

const DEMO_INTERLUDE_SLIDES: Array<SlideSpec> = [
  {
    title: '...',
    subtitle: '',
    bullets: [],
  },
  {
    title: 'Project structure',
    subtitle: 'What was used',
    bullets: [
      'Frontend — TanStack Start + Router, React 19, Tailwind, shadcn/ui.',
      'Backend — Convex for reactive reads, server mutations, file storage on the evaluation pipeline.',
      'Scraping — Firecrawl v2 scrape converts arbitrary PDP URLs into markdown + structured media.',
      'AI — OpenRouter routes listing classifier, tri-model reviews, and Gemini photo SKU pass.',
    ],
  },
  {
    title: 'Questions?',
    subtitle: 'Thank you',
    bullets: [],
  },
]

export const PresentationDemoSection = React.memo(
  function PresentationDemoSection() {
    return (
      <PresentationDeck
        slides={DEMO_INTERLUDE_SLIDES}
        headerLabel="Presentation Part II"
      />
    )
  },
)
