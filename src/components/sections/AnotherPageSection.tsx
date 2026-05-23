import { Link } from '@tanstack/react-router'

export function AnotherPageSection() {
  return (
    <main className="flex flex-col gap-16 p-8">
      <h1 className="text-center text-4xl font-bold">Pressu</h1>
      <div className="mx-auto flex max-w-lg flex-col gap-8">
        <Link to="/" className="text-blue-600 underline hover:no-underline">
          Back
        </Link>
      </div>
    </main>
  )
}
