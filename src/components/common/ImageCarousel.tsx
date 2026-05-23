import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '~/components/ui/button'
import { cn } from '~/lib/utils'

export function ImageCarousel({
  images,
  alt,
}: {
  images: Array<string>
  alt: string
}) {
  const [index, setIndex] = React.useState(0)
  const count = images.length
  const hasMultiple = count > 1

  React.useEffect(() => {
    setIndex((current) => (current >= count ? Math.max(0, count - 1) : current))
  }, [count])

  const goTo = React.useCallback(
    (next: number) => {
      setIndex((next + count) % count)
    },
    [count],
  )

  if (count === 0) return null

  return (
    <div className="flex flex-col gap-3">
      <div className="relative overflow-hidden rounded-lg border bg-muted/30">
        <img
          src={images[index]}
          alt={alt}
          loading={index === 0 ? 'eager' : 'lazy'}
          className="mx-auto max-h-[min(50vh,24rem)] w-full object-contain"
        />
        {hasMultiple ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="absolute top-1/2 left-2 -translate-y-1/2 bg-background/90 shadow-sm backdrop-blur-sm"
              onClick={() => goTo(index - 1)}
              aria-label="Previous image"
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="absolute top-1/2 right-2 -translate-y-1/2 bg-background/90 shadow-sm backdrop-blur-sm"
              onClick={() => goTo(index + 1)}
              aria-label="Next image"
            >
              <ChevronRightIcon />
            </Button>
            <span className="absolute right-3 bottom-3 rounded-md bg-background/90 px-2 py-0.5 text-xs font-medium tabular-nums shadow-sm backdrop-blur-sm">
              {index + 1} / {count}
            </span>
          </>
        ) : null}
      </div>

      {hasMultiple ? (
        <div
          className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Image thumbnails"
        >
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Image ${i + 1} of ${count}`}
              onClick={() => setIndex(i)}
              className={cn(
                'size-14 shrink-0 snap-start overflow-hidden rounded-md border-2 transition-colors',
                i === index
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'border-transparent opacity-70 hover:opacity-100',
              )}
            >
              <img
                src={src}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
