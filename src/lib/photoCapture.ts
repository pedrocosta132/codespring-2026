const MAX_DIMENSION = 1600
const JPEG_QUALITY = 0.85
const MAX_BYTES = 4 * 1024 * 1024

export async function captureCanvasToJpegBlob(
  canvas: HTMLCanvasElement,
): Promise<Blob> {
  let quality = JPEG_QUALITY
  let blob = await canvasToJpeg(canvas, quality)
  while (blob.size > MAX_BYTES && quality > 0.4) {
    quality -= 0.1
    blob = await canvasToJpeg(canvas, quality)
  }
  if (blob.size > MAX_BYTES) {
    throw new Error('Photo is too large. Try better lighting or move closer.')
  }
  return blob
}

function canvasToJpeg(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not encode photo'))),
      'image/jpeg',
      quality,
    )
  })
}

/** Draw video frame to canvas, scaled so longest side ≤ MAX_DIMENSION. */
export function drawVideoFrameToCanvas(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
): void {
  const { videoWidth, videoHeight } = video
  if (!videoWidth || !videoHeight) {
    throw new Error('Camera not ready')
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(videoWidth, videoHeight))
  const w = Math.round(videoWidth * scale)
  const h = Math.round(videoHeight * scale)

  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not get canvas context')
  ctx.drawImage(video, 0, 0, w, h)
}
