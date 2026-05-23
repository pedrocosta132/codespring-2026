import * as React from 'react'
import type { Doc } from '../../../convex/_generated/dataModel'
import { ImageCarousel } from '~/components/common/ImageCarousel'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '~/components/ui/card'

const DESCRIPTION_PREVIEW_LENGTH = 280

export function ListingHero({
  result,
  isPhoto = false,
}: {
  result: Doc<'crawlResults'>
  isPhoto?: boolean
}) {
  const [showRaw, setShowRaw] = React.useState(false)
  const [descriptionExpanded, setDescriptionExpanded] = React.useState(false)

  const title = result.title?.trim() || 'Untitled listing'
  const description = result.description?.trim()
  const showDescriptionToggle =
    description != null && description.length > DESCRIPTION_PREVIEW_LENGTH
  const descriptionPreview =
    showDescriptionToggle && !descriptionExpanded
      ? `${description.slice(0, DESCRIPTION_PREVIEW_LENGTH).trimEnd()}…`
      : description

  return (
    <Card>
      <CardHeader className="border-b pb-6">
        <CardTitle className="text-xl leading-snug font-semibold sm:text-2xl">
          {title}
        </CardTitle>
        {isPhoto ? (
          <CardDescription>Captured photo</CardDescription>
        ) : (
          <CardDescription className="break-all">
            <a
              href={result.url}
              target="_blank"
              rel="noreferrer noopener"
              className="text-primary underline-offset-4 hover:underline"
            >
              {result.url}
            </a>
          </CardDescription>
        )}
        {result.sourceWebsite ? (
          <p className="text-muted-foreground font-mono text-xs">
            {result.sourceWebsite}
          </p>
        ) : null}
      </CardHeader>

      <CardContent className="flex flex-col gap-6 pt-6">
        {result.images && result.images.length > 0 ? (
          <ImageCarousel images={result.images} alt={title} />
        ) : null}

        {description ? (
          <div className="flex flex-col gap-2">
            <h3 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              Description
            </h3>
            <p className="text-sm leading-relaxed">{descriptionPreview}</p>
            {showDescriptionToggle ? (
              <button
                type="button"
                onClick={() => setDescriptionExpanded((v) => !v)}
                className="text-primary w-fit text-sm font-medium underline-offset-4 hover:underline"
              >
                {descriptionExpanded ? 'Show less' : 'Read more'}
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setShowRaw((v) => !v)}
            className="text-muted-foreground hover:text-foreground w-fit text-sm font-medium"
          >
            {showRaw ? 'Hide' : 'Show'} raw page content
          </button>
          {showRaw ? (
            <pre className="border-border bg-muted/30 max-h-[min(60vh,32rem)] overflow-auto rounded-md border p-4 text-xs leading-relaxed whitespace-pre-wrap">
              {result.rawContent}
            </pre>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
