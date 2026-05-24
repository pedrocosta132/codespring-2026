import * as React from 'react'
import {
  PresentationDeck,
  type SlideSpec,
} from '~/components/common/PresentationDeck'

const SLIDES: Array<SlideSpec> = [
  {
    variant: 'cover',
    title: 'Pressu',
    subtitle: "Know exactly what you're buying — before you buy it.",
    bullets: [],
  },
  {
    title: 'The team',
    subtitle: 'Built to ship',
    bullets: ['Pedro Costa — Full-Stack Engineer @ CRON Studio'],
  },
  {
    title: 'The problem',
    subtitle: "You've been here before",
    bullets: [
      "You read the whole listing and still can't tell if it's actually what you need — specs blur, claims pile up, nothing cuts through.",
      '"Is this price fair? Can I negotiate?" — without comparable listings or seller patterns, it\'s always a blind guess.',
      'So you paste the link to a friend, ask ChatGPT, or just trust your gut. No structure, no confidence — just hope you got it right.',
    ],
  },
  {
    title: 'The solution',
    subtitle: "A buyer's analyst in your pocket",
    bullets: [
      "Paste any product URL — or snap a photo. Pressu reads the full listing so you don't have to.",
      'Multiple AI models cross-check the claims, flag the risks, and benchmark the price against alternatives.',
      'You get a structured report: what to trust, what to verify, and exactly what to say to the seller.',
      'Under a minute. No setup. Works on any product from any store.',
    ],
  },
  {
    title: 'The market',
    subtitle: 'Big, broken, and wide open',
    bullets: [
      'Global e-commerce tops $6 trillion annually — every single transaction starts with a product listing someone has to evaluate.',
      'The tools buyers have today: a search engine, a gut feeling, and maybe a friend to text.',
      "AI shopping tools are everywhere. None of them actually read the listing. That's what we do.",
    ],
  },
  {
    title: 'Why we win',
    subtitle: 'Not another chatbot',
    bullets: [
      'Browser extensions show a trust badge — not a claim-by-claim breakdown of what the listing actually says.',
      'Price trackers show price history — not whether the listing itself is misleading or the specs are vague.',
      "AI chatbots make things up. Pressu only surfaces what's on the page — every insight is grounded in scraped fact.",
    ],
  },
  {
    title: 'Progress',
    subtitle: 'Shipped in days, not months',
    bullets: [
      'URL evaluation — live ✅',
      'Multi-model cross-checking with real-time UI — live ✅',
      'Photo-based product analysis — live ✅',
      'Auth, usage limits, prompt refinement — in progress',
      'Next: shareable report links, deeper negotiation scripts, more models.',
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
