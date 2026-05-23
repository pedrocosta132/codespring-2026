import * as React from 'react'

export function EvaluationThumbnail({
  thumbnailUrl,
  listingTitle,
}: {
  thumbnailUrl?: string
  listingTitle?: string
}) {
  const [broken, setBroken] = React.useState(false)

  const alt =
    listingTitle?.trim().slice(0, 120) ?? 'Listing thumbnail placeholder'

  if (!thumbnailUrl || broken) {
    return (
      <div className="bg-muted text-muted-foreground flex aspect-[4/3] w-full items-center justify-center px-4 text-center text-xs leading-snug">
        {thumbnailUrl && broken ? 'Image unavailable' : 'No thumbnail yet'}
      </div>
    )
  }

  return (
    <div className="bg-muted relative aspect-[4/3] w-full overflow-hidden">
      <img
        src={thumbnailUrl}
        alt={alt}
        className="h-full w-full object-cover"
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
      />
    </div>
  )
}
