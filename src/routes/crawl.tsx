import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/crawl')({
  beforeLoad: () => {
    throw redirect({ to: '/' })
  },
})
