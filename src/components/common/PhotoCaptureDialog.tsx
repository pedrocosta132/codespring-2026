import { useMutation } from 'convex/react'
import { CameraIcon } from 'lucide-react'
import * as React from 'react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { Button } from '~/components/ui/button'
import {
  captureCanvasToJpegBlob,
  drawVideoFrameToCanvas,
} from '~/lib/photoCapture'
import { cn } from '~/lib/utils'

export type PhotoCaptureDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmitted: (evaluationId: Id<'evaluations'>) => void | Promise<void>
}

export function PhotoCaptureDialog({
  open,
  onOpenChange,
  onSubmitted,
}: PhotoCaptureDialogProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const streamRef = React.useRef<MediaStream | null>(null)

  const [phase, setPhase] = React.useState<
    'idle' | 'starting' | 'live' | 'preview'
  >('idle')
  const [isUploading, setIsUploading] = React.useState(false)
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  const generateUpload = useMutation(api.evaluations.generatePhotoUploadUrl)
  const finalizePhoto = useMutation(api.evaluations.finalizePhotoSubmission)

  const stopCamera = React.useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  const clearPreview = React.useCallback(() => {
    setPreviewUrl(null)
  }, [])

  const startCamera = React.useCallback(async () => {
    setError(null)
    setPhase('starting')
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          'Camera not available. Use HTTPS or localhost and allow camera access.',
        )
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      streamRef.current = stream
      const video = videoRef.current
      if (!video) throw new Error('Video element missing')
      video.srcObject = stream
      await video.play()
      setPhase('live')
    } catch (err) {
      setPhase('idle')
      setError(
        err instanceof Error ? err.message : 'Could not access the camera',
      )
    }
  }, [])

  React.useEffect(() => {
    if (!open) {
      stopCamera()
      clearPreview()
      setPhase('idle')
      setError(null)
      return
    }
    void startCamera()
    return () => {
      stopCamera()
      clearPreview()
    }
  }, [open, startCamera, stopCamera, clearPreview])

  function handleCapture() {
    setError(null)
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    try {
      drawVideoFrameToCanvas(video, canvas)
      clearPreview()
      const url = canvas.toDataURL('image/jpeg', 0.85)
      setPreviewUrl(url)
      stopCamera()
      setPhase('preview')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Capture failed')
    }
  }

  function handleRetake() {
    clearPreview()
    setPhase('idle')
    void startCamera()
  }

  async function handleSubmitPhoto() {
    setError(null)
    const canvas = canvasRef.current
    if (!canvas) return
    setIsUploading(true)
    try {
      const blob = await captureCanvasToJpegBlob(canvas)
      const { uploadUrl, evaluationId } = await generateUpload({})

      const uploadRes = await fetch(uploadUrl, {
        method: 'POST',
        headers: { 'Content-Type': blob.type },
        body: blob,
      })
      if (!uploadRes.ok) {
        throw new Error(`Upload failed (${uploadRes.status})`)
      }
      const { storageId } = (await uploadRes.json()) as {
        storageId: Id<'_storage'>
      }

      await finalizePhoto({ evaluationId, storageId })
      onOpenChange(false)
      await onSubmitted(evaluationId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setIsUploading(false)
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-capture-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/60"
        aria-label="Close"
        onClick={() => onOpenChange(false)}
      />
      <div
        className={cn(
          'border-border bg-background relative z-10 flex w-full max-w-lg flex-col gap-4 rounded-xl border p-5 shadow-lg',
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="photo-capture-title"
              className="text-lg font-semibold tracking-tight"
            >
              Take a product photo
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Point your webcam at the item. We identify it and estimate new vs
              used market prices.
            </p>
          </div>
        </div>

        <div className="bg-muted/40 relative aspect-[4/3] overflow-hidden rounded-lg border">
          {phase === 'preview' && previewUrl ? (
            <img
              src={previewUrl}
              alt="Captured product"
              className="size-full object-contain"
            />
          ) : (
            <video
              ref={videoRef}
              className={cn(
                'size-full object-cover',
                phase !== 'live' && phase !== 'starting' && 'opacity-0',
              )}
              playsInline
              muted
            />
          )}
          {phase === 'starting' ? (
            <p className="text-muted-foreground absolute inset-0 flex items-center justify-center text-sm">
              Starting camera…
            </p>
          ) : null}
          <canvas ref={canvasRef} className="hidden" aria-hidden />
        </div>

        {error ? (
          <p className="text-destructive text-sm">{error}</p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {phase === 'live' ? (
            <Button type="button" onClick={handleCapture} className="gap-2">
              <CameraIcon className="size-4" aria-hidden />
              Capture
            </Button>
          ) : null}
          {phase === 'preview' ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleRetake}
                disabled={isUploading}
              >
                Retake
              </Button>
              <Button
                type="button"
                onClick={() => void handleSubmitPhoto()}
                disabled={isUploading}
              >
                {isUploading ? 'Analyzing…' : 'Analyze photo'}
              </Button>
            </>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isUploading}
          >
            Cancel
          </Button>
        </div>
      </div>
    </div>
  )
}
