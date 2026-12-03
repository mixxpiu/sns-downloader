import { memo, useCallback, useMemo, useState } from "react"
import { useProxyFallback } from "@/hooks/useProxyFallback"
import type { MediaItem } from "../../../shared/types.ts"
import { MediaActions } from "./MediaActions"
import { VideoQualitySelect } from "./VideoQualitySelect"

export interface VideoCardProps {
  item: MediaItem
  index: number
  isDownloading: boolean
  downloadProgress?: number | null
  onDownload: (item: MediaItem, index: number, formatIndex: number) => void
}

export const VideoCard = memo(function VideoCard({
  item,
  index,
  isDownloading,
  downloadProgress,
  onDownload,
}: VideoCardProps) {
  const [selectedFormatIndex, setSelectedFormatIndex] = useState(0)
  const formats = useMemo(() => item.formats ?? [], [item.formats])
  const currentVideoUrl = formats[selectedFormatIndex]?.url ?? item.url
  const { effectiveUrl: effectiveVideoUrl, handleError: handleVideoError } =
    useProxyFallback(currentVideoUrl)

  const handleDownload = useCallback(() => {
    onDownload(item, index, selectedFormatIndex)
  }, [item, index, selectedFormatIndex, onDownload])

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card text-sm text-card-foreground shadow-xs">
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-black">
        <video
          key={effectiveVideoUrl}
          src={effectiveVideoUrl}
          poster={item.thumb}
          controls
          playsInline
          preload="metadata"
          onError={handleVideoError}
          className="mx-auto size-full object-contain"
        >
          Your browser does not support direct video playback.
        </video>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-4">
        <div className="flex flex-wrap items-center gap-2">
          <VideoQualitySelect
            formats={formats}
            selectedIndex={selectedFormatIndex}
            onSelectIndex={setSelectedFormatIndex}
          />
        </div>

        <MediaActions
          url={currentVideoUrl}
          isDownloading={isDownloading}
          downloadProgress={downloadProgress}
          onDownload={handleDownload}
        />
      </div>
    </article>
  )
})
