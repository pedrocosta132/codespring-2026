import { Link } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { SearchIcon } from 'lucide-react'
import * as React from 'react'
import { api } from '../../../convex/_generated/api'
import { EvaluationGridCard } from '~/components/common/EvaluationGridCard'
import { HomeLayout } from '~/components/common/HomeLayout'
import { Input } from '~/components/ui/input'

const SEARCH_DEBOUNCE_MS = 320

export const EvaluationsBrowseSection = React.memo(
  function EvaluationBrowseInner() {
    const [searchInput, setSearchInput] = React.useState('')
    const [debouncedSearch, setDebouncedSearch] = React.useState('')

    React.useEffect(() => {
      const t = window.setTimeout(() => {
        setDebouncedSearch(searchInput)
      }, SEARCH_DEBOUNCE_MS)
      return () => window.clearTimeout(t)
    }, [searchInput])

    const searchNeedle =
      debouncedSearch.trim().length > 0 ? debouncedSearch.trim() : undefined

    const rows = useQuery(api.evaluations.listWithThumbnails, {
      limit: 60,
      ...(searchNeedle !== undefined ? { search: searchNeedle } : {}),
    })

    const hasAnyRows = rows !== undefined && rows.length > 0
    const isFiltering = Boolean(searchNeedle)

    return (
      <HomeLayout>
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 sm:px-8">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                My evaluations
              </h1>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="relative">
                <SearchIcon
                  aria-hidden
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
                />
                <Input
                  type="search"
                  placeholder="Search by title, site, keywords…"
                  value={searchInput}
                  autoComplete="off"
                  aria-label="Filter evaluations"
                  className="pl-9 rounded-full"
                  spellCheck={false}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </span>
            </label>
          </div>

          {rows === undefined ? (
            <p className="text-muted-foreground text-sm">Loading…</p>
          ) : rows.length === 0 && !isFiltering ? (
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
          ) : rows.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No evaluations match &ldquo;{searchNeedle}&rdquo;. Try different
              words or{' '}
              <button
                type="button"
                className="text-primary underline-offset-4 hover:underline"
                onClick={() => {
                  setSearchInput('')
                  setDebouncedSearch('')
                }}
              >
                clear search
              </button>
              .
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {rows.map((row) => (
                <EvaluationGridCard key={row._id} row={row} />
              ))}
            </ul>
          )}

          {hasAnyRows && isFiltering ? (
            <p className="text-muted-foreground text-xs leading-relaxed">
              Matches must include every word in your query (within the
              submission URL, title, and the start of the description). Showing
              up to 60 hits from the newest 300 evaluations scanned.
            </p>
          ) : null}
        </div>
      </HomeLayout>
    )
  },
)
