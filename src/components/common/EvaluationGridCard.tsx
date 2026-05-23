import { Link } from '@tanstack/react-router'
import type { Doc, Id } from '../../../convex/_generated/dataModel'
import { evaluationStatusLabel } from './EvaluationLabels'
import { EvaluationThumbnail } from './EvaluationThumbnail'

export type EvaluationGridRow = {
  _id: Id<'evaluations'>
  _creationTime: number
  url: string
  status: Doc<'evaluations'>['status']
  thumbnailUrl?: string
  listingTitle?: string
}

function hostnameOnly(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function statusBadgeClass(status: Doc<'evaluations'>['status']): string {
  switch (status) {
    case 'completed':
      return 'bg-primary/10 text-primary'
    case 'failed':
      return 'bg-destructive/10 text-destructive'
    default:
      return 'bg-muted text-muted-foreground'
  }
}

export function EvaluationGridCard({ row }: { row: EvaluationGridRow }) {
  const when = new Date(row._creationTime).toLocaleString(undefined, {
    dateStyle: 'short',
    timeStyle: 'short',
  })
  const to =
    row.status === 'completed' || row.status === 'failed'
      ? '/evaluate/$evaluationId/results'
      : '/evaluate/$evaluationId/progress'

  const title =
    row.listingTitle?.trim() || hostnameOnly(row.url) || row.url

  return (
    <li>
      <Link
        to={to}
        params={{ evaluationId: row._id }}
        className="hover:border-primary/40 group flex flex-col overflow-hidden rounded-lg border bg-card text-card-foreground shadow-xs transition-colors"
      >
        <EvaluationThumbnail
          thumbnailUrl={row.thumbnailUrl}
          listingTitle={row.listingTitle}
        />
        <div className="flex flex-col gap-2 p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <span className="text-muted-foreground font-mono text-[10px] leading-tight">
              {when}
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${statusBadgeClass(row.status)}`}
            >
              {evaluationStatusLabel(row.status)}
            </span>
          </div>
          <p className="group-hover:text-primary line-clamp-2 text-sm font-medium leading-snug">
            {title}
          </p>
          <p className="text-muted-foreground line-clamp-2 font-mono text-xs break-all">
            {row.url}
          </p>
        </div>
      </Link>
    </li>
  )
}
