import { createFileRoute } from '@tanstack/react-router'
import { PresentationDemoSection } from '~/components/sections/PresentationDemoSection'

export const Route = createFileRoute('/presentation/demo')({
  component: PresentationDemoPage,
})

function PresentationDemoPage() {
  return <PresentationDemoSection />
}
