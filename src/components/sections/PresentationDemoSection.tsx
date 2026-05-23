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
      'Frontend: TanStack Start, React, Tailwind + shadcn/ui',
      'Backend: Convex (real-time database, serverless functions)',
      'Build: Vite',
      'Sraping: Firecrawl',
      'AI: OpenRouter (gemini-flash-lite, gpt-4o-mini, deepseek-v3)',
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
