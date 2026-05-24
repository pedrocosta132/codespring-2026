import { useNavigate } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import * as React from 'react'
import { api } from '../../../convex/_generated/api'
import { HeroFloatingEmojis } from '~/components/common/HeroFloatingEmojis'
import { PhotoCaptureDialog } from '~/components/common/PhotoCaptureDialog'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import type { Id } from '../../../convex/_generated/dataModel'
import { CameraIcon } from 'lucide-react'

export const HomeHeroSection = React.memo(function HomeHeroSection() {
  const navigate = useNavigate()
  const [urlInput, setUrlInput] = React.useState('')
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [photoDialogOpen, setPhotoDialogOpen] = React.useState(false)

  const submit = useMutation(api.evaluations.submit)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitError(null)
    const url = urlInput.trim()
    if (!url) {
      setSubmitError('Enter a product URL.')
      return
    }
    try {
      new URL(url)
    } catch {
      setSubmitError("That doesn't look like a valid URL (include https://).")
      return
    }

    setIsSubmitting(true)
    try {
      const id = await submit({ url })
      await navigate({
        to: '/evaluate/$evaluationId/progress',
        params: { evaluationId: id },
      })
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submit failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="relative py-16 text-center flex items-center justify-center md:py-24 md:min-h-[75svh]">
      <HeroFloatingEmojis />
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center px-4 sm:px-6">
        <h1 className="text-balance text-4xl font-semibold tracking-tight md:text-5xl lg:text-6xl">
          Find out if the price is{' '}
          <span className="text-orange-500">right</span>
        </h1>
        <p className="text-muted-foreground mt-4 max-w-lg text-base leading-relaxed md:text-lg">
          Give us the product. We give you the correct choice.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-10 flex w-full max-w-2xl flex-col gap-4"
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="url"
              name="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://shop.example.com/product/abc"
              className="h-11 flex-1 text-base"
              autoComplete="off"
              disabled={isSubmitting}
            />
            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              className="shrink-0 px-8 h-[44px]"
            >
              {isSubmitting ? 'Starting…' : 'Evaluate'}
            </Button>
          </div>

          <div className="flex flex-col items-center gap-3">
            <span className="text-muted-foreground text-sm">or</span>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              disabled={isSubmitting}
              onClick={() => setPhotoDialogOpen(true)}
              className="text-muted-foreground"
            >
              <CameraIcon aria-hidden />
              Take photo
            </Button>
          </div>

          {submitError ? (
            <p className="text-destructive text-left text-sm">{submitError}</p>
          ) : null}
        </form>

        <PhotoCaptureDialog
          open={photoDialogOpen}
          onOpenChange={setPhotoDialogOpen}
          onSubmitted={async (evaluationId: Id<'evaluations'>) => {
            await navigate({
              to: '/evaluate/$evaluationId/progress',
              params: { evaluationId },
            })
          }}
        />
      </div>
    </section>
  )
})
