import * as React from 'react'
import type { Doc } from '../../../convex/_generated/dataModel'

export function CrawlResultView({ result }: { result: Doc<'crawlResults'> }) {
  const [showRaw, setShowRaw] = React.useState(false)

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-medium">Source listing</h2>
      <dl className="grid gap-3 text-sm sm:grid-cols-[8rem_1fr]">
        <dt className="text-muted-foreground">URL</dt>
        <dd className="break-all">
          <a
            href={result.url}
            target="_blank"
            rel="noreferrer noopener"
            className="text-primary underline-offset-4 hover:underline"
          >
            {result.url}
          </a>
        </dd>
        {result.title ? (
          <>
            <dt className="text-muted-foreground">Title</dt>
            <dd>{result.title}</dd>
          </>
        ) : null}
        {result.description ? (
          <>
            <dt className="text-muted-foreground">Description</dt>
            <dd className="leading-relaxed">{result.description}</dd>
          </>
        ) : null}
        {result.sourceWebsite ? (
          <>
            <dt className="text-muted-foreground">Vendor</dt>
            <dd className="font-mono text-xs">{result.sourceWebsite}</dd>
          </>
        ) : null}
      </dl>

      {result.images && result.images.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-muted-foreground text-sm font-medium">
            Images ({result.images.length})
          </h3>
          <ul className="flex max-h-32 flex-col gap-1 overflow-y-auto text-xs">
            {result.images.slice(0, 10).map((src) => (
              <li key={src} className="truncate font-mono">
                <a
                  href={src}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {src}
                </a>
              </li>
            ))}
            {result.images.length > 10 ? (
              <li className="text-muted-foreground">
                +{result.images.length - 10} more
              </li>
            ) : null}
          </ul>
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
          <pre className="border-border bg-card text-card-foreground max-h-[min(60vh,32rem)] overflow-auto rounded-md border p-4 text-xs leading-relaxed whitespace-pre-wrap">
            {result.rawContent}
          </pre>
        ) : null}
      </div>
    </div>
  )
}
