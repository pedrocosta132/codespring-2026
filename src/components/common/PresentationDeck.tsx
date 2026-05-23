import { Link, useNavigate } from '@tanstack/react-router'
import * as React from 'react'
import { HeroFloatingEmojis } from '~/components/common/HeroFloatingEmojis'
import { cn } from '~/lib/utils'

const SLIDE_TRANSITION_MS = 380

export type SlideSpec = {
  /** First slide: project name only, last letter accented in orange. */
  variant?: 'cover'
  title: string
  subtitle?: string
  bullets: Array<string>
}

function ProjectNameHeading({ name }: { name: string }) {
  if (!name.length) return null
  const head = name.slice(0, -1)
  const accent = name.slice(-1)
  return (
    <h1 className="text-balance text-5xl leading-tight font-semibold tracking-tight sm:text-6xl md:text-7xl lg:text-8xl">
      {head}
      <span className="text-orange-500">{accent}</span>
    </h1>
  )
}

type PresentationDeckProps = {
  slides: Array<SlideSpec>
  headerLabel: string
}

export const PresentationDeck = React.memo(function PresentationDeck({
  slides,
  headerLabel,
}: PresentationDeckProps) {
  const navigate = useNavigate()
  const [slideIndex, setSlideIndex] = React.useState(0)
  const [textOpaque, setTextOpaque] = React.useState(true)
  const swappingRef = React.useRef(false)
  const slideIndexRef = React.useRef(0)
  const transitionTimerRef = React.useRef<number | undefined>(undefined)

  const emojiLayoutShuffle = slideIndex * 7

  React.useEffect(() => {
    slideIndexRef.current = slideIndex
  }, [slideIndex])

  const goRelative = React.useCallback(
    (delta: number) => {
      const current = slideIndexRef.current
      if (delta === 1 && current === slides.length - 1) {
        navigate({ to: '/' })
        return
      }
      const next = current + delta
      if (
        next < 0 ||
        next >= slides.length ||
        swappingRef.current ||
        next === current
      )
        return
      swappingRef.current = true

      window.clearTimeout(transitionTimerRef.current)
      setTextOpaque(false)

      transitionTimerRef.current = window.setTimeout(() => {
        setSlideIndex(next)
        swappingRef.current = false
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setTextOpaque(true))
        })
      }, SLIDE_TRANSITION_MS)
    },
    [navigate, slides.length],
  )

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      const t = e.target as HTMLElement | null
      if (
        t &&
        (t.tagName === 'INPUT' ||
          t.tagName === 'TEXTAREA' ||
          t.isContentEditable)
      ) {
        return
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault()
        goRelative(1)
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault()
        goRelative(-1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goRelative])

  React.useEffect(
    () => () => window.clearTimeout(transitionTimerRef.current),
    [],
  )

  const slide = slides[slideIndex]
  const slideIsTitleOnlyLayout =
    slide.variant === 'cover' || (!slide.subtitle && slide.bullets.length === 0)

  return (
    <main className="bg-background relative flex min-h-[100svh] flex-col overflow-hidden">
      <div className="absolute inset-x-0 top-14 bottom-0 sm:top-16">
        <HeroFloatingEmojis layoutShuffle={emojiLayoutShuffle} />
      </div>

      <header className="border-border bg-background/80 supports-backdrop-filter:bg-background/60 relative z-20 flex shrink-0 items-center justify-between border-b px-4 py-3 backdrop-blur-sm sm:px-6">
        <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {headerLabel}
        </span>
        <div className="flex items-center gap-3">
          <span className="text-muted-foreground text-xs tabular-nums">
            Slide {slideIndex + 1} / {slides.length}
          </span>
          <Link
            to="/"
            className="text-muted-foreground hover:text-foreground text-sm underline underline-offset-4"
          >
            Exit
          </Link>
        </div>
      </header>

      <section
        aria-live="polite"
        role="article"
        className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-16"
      >
        <div
          className={cn(
            'text-foreground mx-auto flex w-full max-w-4xl flex-col items-center gap-8',
            'transition-opacity ease-in-out',
            textOpaque
              ? 'opacity-100 duration-[420ms]'
              : 'opacity-0 duration-[320ms]',
            slideIsTitleOnlyLayout && 'gap-0',
          )}
        >
          {slide.variant === 'cover' ? (
            <div className="space-y-4">
              <ProjectNameHeading name={slide.title} />
              {slide.subtitle ? (
                <p className="text-muted-foreground mx-auto text-center max-w-xl text-lg md:text-xl">
                  {slide.subtitle}
                </p>
              ) : null}
            </div>
          ) : (
            <>
              <div className="space-y-4">
                <h1 className="text-balance text-center text-4xl leading-tight font-semibold tracking-tight sm:text-5xl md:text-6xl">
                  {slide.title}
                </h1>
                {slide.subtitle ? (
                  <p className="text-muted-foreground mx-auto max-w-xl text-center text-lg md:text-xl">
                    {slide.subtitle}
                  </p>
                ) : null}
              </div>
              {slide.bullets.length > 0 ? (
                <ul className="mx-auto mt-[15svh] flex max-w-2xl flex-col gap-5 text-left text-base leading-snug md:text-lg">
                  {slide.bullets.map((line) => (
                    <li
                      key={line}
                      className="marker:text-orange-500 list-disc ps-8 text-pretty"
                    >
                      {line}
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          )}
        </div>
      </section>
    </main>
  )
})
