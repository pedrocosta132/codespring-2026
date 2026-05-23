import { Link } from '@tanstack/react-router'

export function SiteFooter() {
  return (
    <footer className="py-12 bg-muted">
      <div className="mx-auto flex flex-col gap-12 max-w-6xl px-4 sm:px-6">
        <p className="text-3xl font-semibold tracking-tight transition-opacity hover:opacity-80">
          <span className="text-neutral-950 dark:text-neutral-100">Press</span>
          <span className="text-orange-500">u</span>
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <h3 className="text-base text-muted-foreground mb-1">Works with</h3>
            <p className="text-lg font-medium">Amazon</p>
            <p className="text-lg font-medium">Ebay</p>
            <p className="text-lg font-medium">Worten</p>
            <p className="text-lg font-medium">Fnac</p>
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="text-base text-muted-foreground mb-1">Learn more</h3>
            <Link
              to="/presentation"
              className="text-lg font-medium hover:underline"
            >
              Presentation
            </Link>
            <Link
              to="/presentation/demo"
              className="text-lg font-medium hover:underline"
            >
              Presentation Part II
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
