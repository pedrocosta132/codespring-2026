import * as React from 'react'
import { FeaturesBento } from '~/components/common/FeaturesBento'

export const HomeFeaturesSection = React.memo(function HomeFeaturesSection() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <FeaturesBento />
    </div>
  )
})
