import { memo, useCallback } from "react"
import { useProxyFallback } from "@/hooks/useProxyFallback"
import type { MediaItem } from "../../../shared/types.ts"
import { MediaActions } from "./MediaActions"

export interface PhotoCardProps {
  item: MediaItem
  index: number
  isDownloading: boolean
  downloadProgress?: number | null
  onDownload: (item: MediaItem, index: number) => void
}

export const PhotoCard = memo(function PhotoCard({
  item,
  index,
  isDownloading,
  downloadProgress,
  onDownload,
}: PhotoCardProps) {
  const { effectiveUrl, handleError } = useProxyFallback(item.url)

  const handleDownload = useCallback(() => {
    onDownload(item, index)
  }, [item, index, onDownload])

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card text-sm text-card-foreground shadow-xs">
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-muted/20">
        <img
          src={effectiveUrl}
          alt={`Image ${index + 1}`}
          loading="lazy"
          decoding="async"
          onError={handleError}
          className="size-full object-contain"
        />
      </div>

      <div className="flex items-center justify-end gap-1.5 border-t border-border p-4">
        <MediaActions
          url={item.url}
          isDownloading={isDownloading}
          downloadProgress={downloadProgress}
          onDownload={handleDownload}
        />
      </div>
    </article>
  )
})
