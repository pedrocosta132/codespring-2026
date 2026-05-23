import { createFileRoute } from '@tanstack/react-router'
import { HomeLayout } from '~/components/common/HomeLayout'
import { HomeFeaturesSection } from '~/components/sections/HomeFeaturesSection'
import { HomeHeroSection } from '~/components/sections/HomeHeroSection'

export const Route = createFileRoute('/')({
  component: HomePage,
})

function HomePage() {
  return (
    <HomeLayout>
      <HomeHeroSection />
      <HomeFeaturesSection />
    </HomeLayout>
  )
}
