import { Link } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import * as React from 'react'
import { api } from '../../../convex/_generated/api'
import { EvaluationGridCard } from '~/components/common/EvaluationGridCard'
import { HomeLayout } from '~/components/common/HomeLayout'

export const EvaluationsBrowseSection = React.memo(
  function EvaluationsBrowseSection() {
    const rows = useQuery(api.evaluations.listWithThumbnails, { limit: 60 })

    return (
      <HomeLayout>
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 sm:px-8">
          <header className="flex flex-col gap-2">
            <Link
              to="/"
              className="text-muted-foreground text-sm underline-offset-4 hover:underline"
            >
              ← Home
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight">
              All evaluations
            </h1>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Newest first. Thumbnails use the first image from the scraped
              listing when the crawler captured one.
            </p>
          </header>

          {rows === undefined ? (
            <p className="text-muted-foreground text-sm">Loading…</p>
          ) : rows.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No evaluations yet.{' '}
              <Link
                to="/"
                className="text-primary underline-offset-4 hover:underline"
              >
                Submit a product URL
              </Link>{' '}
              to start.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {rows.map((row) => (
                <EvaluationGridCard key={row._id} row={row} />
              ))}
            </ul>
          )}
        </div>
      </HomeLayout>
    )
  },
)
