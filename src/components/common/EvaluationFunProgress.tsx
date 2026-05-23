import * as React from 'react'
import { cn } from '~/lib/utils'

/** Product / shopping vibes + playful cars for the conveyor. */
const TRAIN_EMOJIS = [
  '🚂',
  '🛒',
  '🏷️',
  '🔎',
  '📦',
  '💸',
  '🤖',
  '✨',
  '📋',
  '🌐',
  '🧠',
  '💌',
]

const PHOTO_STATUS_LINES = [
  'Looking at your photo…',
  'Identifying the product…',
  'Estimating new market bands…',
  'Checking typical used prices…',
  'Gemini is squinting at pixels…',
  'No live web search — educated guesses only.',
  'Almost ready with your price snapshot.',
]

const FUN_STATUS_LINES = [
  'Crawling the web…',
  'Searching to the ends of Middle-earth…',
  'Teaching robots to comparison-shop.',
  'Following the PDP brick road.',
  'Taking the red link (it shows the markdown).',
  'Consulting the council of scraped headers.',
  'Spider-sensing… wait, wrong franchise.',
  'Negotiating politely with robots.txt.',
  'Reading the prophecy of OpenRouter.',
  'Asking sellers the uncomfortable questions.',
  'Harvester of specs, planter of receipts.',
]

const CAR_COUNT = 8
/** How often the conveyor advances (one step per car ring). */
const TRAIN_TICK_MS = 1400
/** How long each fun status line stays on screen. */
const LINE_CYCLE_MS = 9000
/** Stagger between cars’ pulse wave (seconds). */
const TRAIN_CAR_STAGGER_S = 0.32

function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = React.useState(false)

  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setPrefersReduced(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  return prefersReduced
}

export type EvaluationFunProgressProps = {
  /** Optional muted URL pill under the line. */
  url?: string | null
  /** Photo flow uses different status copy. */
  submissionKind?: 'listing' | 'photo' | null
  /** Shown prominently if backend reported an issue. */
  errorMessage?: string | null
  className?: string
}

export function EvaluationFunProgress({
  url,
  submissionKind = 'listing',
  errorMessage,
  className,
}: EvaluationFunProgressProps) {
  const isPhoto = submissionKind === 'photo'
  const statusLines = isPhoto ? PHOTO_STATUS_LINES : FUN_STATUS_LINES
  const reducedMotion = usePrefersReducedMotion()
  const [trainTick, setTrainTick] = React.useState(0)
  const [lineIndex, setLineIndex] = React.useState(0)

  React.useEffect(() => {
    if (reducedMotion) return
    const id = window.setInterval(
      () => setTrainTick((t) => t + 1),
      TRAIN_TICK_MS,
    )
    return () => clearInterval(id)
  }, [reducedMotion])

  React.useEffect(() => {
    if (reducedMotion) return
    const id = window.setInterval(
      () =>
        setLineIndex((i) => (i + 1) % statusLines.length),
      LINE_CYCLE_MS,
    )
    return () => clearInterval(id)
  }, [reducedMotion, statusLines.length])

  const line = statusLines[lineIndex]

  return (
    <div
      aria-busy="true"
      className={cn('flex flex-col items-center gap-7 text-center', className)}
    >
      <span className="sr-only">
        Evaluation in progress. This page redirects when finished.
      </span>
      <div
        aria-hidden="true"
        className={cn(
          'flex justify-center gap-2 sm:gap-3 md:gap-4',
          'text-4xl tracking-tighter sm:text-5xl md:text-[3.25rem]',
        )}
      >
        {Array.from({ length: CAR_COUNT }, (_, slot) => {
          const idx =
            (reducedMotion ? slot : trainTick + slot) % TRAIN_EMOJIS.length
          const emoji = TRAIN_EMOJIS[idx]

          return (
            <span
              key={slot}
              className={cn(
                'inline-flex min-h-[2.75rem] min-w-[2.75rem] select-none items-center justify-center tabular-nums sm:min-h-14 sm:min-w-14',
                reducedMotion ? 'opacity-95' : 'evaluation-train-car',
              )}
              style={
                reducedMotion
                  ? undefined
                  : { animationDelay: `${slot * TRAIN_CAR_STAGGER_S}s` }
              }
              role="presentation"
            >
              {reducedMotion ? (
                emoji
              ) : (
                <span
                  key={`${emoji}-${trainTick}-${slot}`}
                  className="evaluation-train-emoji-swap inline-flex"
                >
                  {emoji}
                </span>
              )}
            </span>
          )
        })}
      </div>

      <p
        key={reducedMotion ? 'line-static' : lineIndex}
        className={cn(
          'text-foreground max-w-md px-2 text-lg font-medium tracking-tight sm:text-xl md:text-[1.35rem]',
          !reducedMotion && 'evaluation-fun-line-swap',
        )}
      >
        {line}
      </p>

      {errorMessage ? (
        <p className="text-destructive max-w-md text-sm">{errorMessage}</p>
      ) : null}

      {isPhoto ? (
        <p className="text-muted-foreground text-xs opacity-90">
          Photo evaluation · Gemini
        </p>
      ) : url ? (
        <p className="text-muted-foreground max-w-[min(100%,28rem)] truncate text-xs opacity-90">
          {url}
        </p>
      ) : null}
    </div>
  )
}
