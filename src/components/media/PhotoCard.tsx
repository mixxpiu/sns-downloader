import { memo, useCallback } from "react"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog"
import { XIcon } from "lucide-react"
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
      <Dialog>
        <div className="relative aspect-video w-full overflow-hidden bg-muted/20">
          <DialogTrigger
            type="button"
            aria-label={`View Image ${index + 1} full size`}
            className="relative flex h-full w-full cursor-zoom-in items-center justify-center overflow-hidden rounded-none border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <img
              src={effectiveUrl}
              alt={`Image ${index + 1}`}
              loading="lazy"
              decoding="async"
              onError={handleError}
              className="size-full object-contain"
            />
          </DialogTrigger>
        </div>
        <DialogBackdrop className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs" />
        <DialogContent className="fixed inset-4 z-50 m-auto flex max-h-[90vh] max-w-[90vw] flex-col items-center justify-center overflow-hidden rounded-none border-none bg-transparent p-0 shadow-none outline-none">
          <DialogTitle className="sr-only">{`Image ${index + 1}`}</DialogTitle>
          <div className="flex max-h-full max-w-full flex-col items-end gap-2">
            <DialogClose
              aria-label="Close"
              className="inline-flex size-10 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-white/80 transition-all duration-300 ease-out hover:rotate-90 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <XIcon className="size-7" aria-hidden="true" />
            </DialogClose>
            <img
              src={effectiveUrl}
              alt={`Image ${index + 1} full size`}
              onError={handleError}
              className="max-h-[82vh] max-w-full rounded-none object-contain shadow-2xl"
            />
          </div>
        </DialogContent>
      </Dialog>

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
