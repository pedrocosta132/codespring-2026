import { createFileRoute } from '@tanstack/react-router'
import { AnotherPageSection } from '~/components/sections/AnotherPageSection'

export const Route = createFileRoute('/anotherPage')({
  component: AnotherPageRoute,
})

function AnotherPageRoute() {
  return <AnotherPageSection />
}
