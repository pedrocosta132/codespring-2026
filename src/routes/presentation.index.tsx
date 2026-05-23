import { createFileRoute } from '@tanstack/react-router'
import { PresentationSection } from '~/components/sections/PresentationSection'

export const Route = createFileRoute('/presentation/')({
  component: PresentationIndexPage,
})

function PresentationIndexPage() {
  return <PresentationSection />
}
