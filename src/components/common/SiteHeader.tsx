import { Link } from '@tanstack/react-router'

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-md backdrop-saturate-150">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="text-lg font-semibold tracking-tight transition-opacity hover:opacity-80"
        >
          <span className="text-neutral-950 dark:text-neutral-100">Press</span>
          <span className="text-orange-500">u</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link
            to="/evaluations"
            className="text-muted-foreground font-medium transition-colors hover:text-foreground"
          >
            Evaluations
          </Link>
        </nav>
      </div>
    </header>
  )
}
