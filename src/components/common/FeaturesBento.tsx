import { motion, useReducedMotion } from 'motion/react'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { cn } from '~/lib/utils'

const features = [
  {
    title: 'Any product on the web',
    subtitle: 'It just works',
    image:
      'https://rcp.scsstatic.ch/content/dam/assets/b2c/products/hero_collage.png',
  },
  {
    title: 'Get a fair price',
    subtitle: 'No risks',
    image:
      'https://herostash.com.au/cdn/shop/files/CharizardEXObfPSA_800x.png?v=1767859284',
  },
  {
    title: 'Get better alternatives',
    subtitle: "Sometimes it just ain't it",
    image:
      'https://cdn.akamai.steamstatic.com/steamdeck/images/press/renderings/rendering07.png',
  },
  //   {
  //     title: 'Risk flags',
  //     description:
  //       'Vague specs, duplicate media, price signals, and seller red flags.',
  //     icon: Sparkles,
  //     className: '',
  //   },
  //   {
  //     title: 'Comparison table',
  //     description:
  //       'Subject listing plus up to three alternatives you paste or we suggest.',
  //     icon: GitCompare,
  //     className: 'md:col-span-2',
  //   },
  //   {
  //     title: 'Buyer script',
  //     description: 'Ready-to-send seller messages and a return-policy checklist.',
  //     icon: MessageSquareText,
  //     className: 'md:col-span-2',
  //   },
] as const

const bentoViewport = {
  once: true,
  amount: 0.55,
  margin: '0px 0px -20% 0px',
} as const

export function FeaturesBento() {
  const prefersReducedMotion = useReducedMotion()

  return (
    <section id="features" className="scroll-mt-24 py-20 md:py-24">
      <motion.h2
        className="mb-12 text-3xl font-semibold tracking-tight md:text-4xl"
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={bentoViewport}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.55,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        Everything you need before you buy.
      </motion.h2>

      <motion.div className="grid items-stretch gap-3 md:grid-cols-[3fr_2fr_2fr] md:gap-4">
        {features.map((feature, index) => (
          <motion.div
            key={feature.title}
            className="h-full"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={bentoViewport}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.55,
              ease: [0.22, 1, 0.36, 1],
              delay: prefersReducedMotion ? 0 : index * 0.08,
            }}
          >
            <Card
              className={cn(
                'h-full rounded-2xl border-border/60 shadow-sm transition-shadow hover:shadow-md',
              )}
            >
              <CardHeader className="gap-1">
                <p className="text-sm text-muted-foreground">
                  {feature.subtitle}
                </p>
                <CardTitle className="text-2xl font-semibold">
                  {feature.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="-mt-2">
                <img
                  src={feature.image}
                  alt={feature.title}
                  className="w-full h-full object-cover scale-175 translate-y-32"
                />
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>
    </section>
  )
}
