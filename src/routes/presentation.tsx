import { Outlet, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/presentation')({
  component: PresentationLayout,
})

function PresentationLayout() {
  return <Outlet />
}
