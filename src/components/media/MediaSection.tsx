import { Fragment, memo, useCallback, type ReactNode } from "react"
import { Button } from "@ui-sdk/react/button"
import { Download, Loader2 } from "lucide-react"
import { useMediaDownload } from "@/hooks/useMediaDownload"
import type { MediaItem, SocialPost } from "../../../shared/types.ts"
import { DownloadProgressLabel } from "./DownloadProgressLabel"

export interface MediaSectionProps {
  post: SocialPost
  title: string
  icon: ReactNode
  items: MediaItem[]
  downloadAllLabel: string
  downloadAllConfirm: string
  renderCard: (
    item: MediaItem,
    index: number,
    isDownloading: boolean,
    downloadProgress: number | null,
    onDownloadItem: (
      item: MediaItem,
      index: number,
      formatIndex?: number
    ) => void
  ) => ReactNode
}

export const MediaSection = memo(function MediaSection({
  post,
  title,
  icon,
  items,
  downloadAllLabel,
  downloadAllConfirm,
  renderCard,
}: MediaSectionProps) {
  const {
    downloadingIds,
    itemProgressMap,
    isDownloadingAll,
    batchProgress,
    downloadItem,
    downloadAll,
  } = useMediaDownload(post)

  const handleDownloadAll = useCallback(() => {
    void downloadAll(items)
  }, [downloadAll, items])

  if (items.length === 0) return null

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="text-sm font-semibold">
            {title} ({items.length})
          </h3>
        </div>
        {items.length > 1 ? (
          <Button
            data-variant="solid"
            data-agent-confirm={downloadAllConfirm}
            onClick={handleDownloadAll}
            disabled={isDownloadingAll}
            className="h-9 px-3"
          >
            {isDownloadingAll ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="size-4" aria-hidden="true" />
            )}
            <DownloadProgressLabel
              isDownloading={isDownloadingAll}
              progress={batchProgress}
              idleLabel={downloadAllLabel}
            />
          </Button>
        ) : null}
      </div>

      <div
        className={
          items.length === 1
            ? "w-full"
            : "grid grid-cols-1 gap-4 md:grid-cols-2"
        }
      >
        {items.map((item, index) => {
          const isDownloadingThis = Boolean(downloadingIds[item.id])
          const currentProgress = isDownloadingThis
            ? (itemProgressMap[item.id] ?? 0)
            : null

          return (
            <Fragment key={item.id}>
              {renderCard(
                item,
                index,
                isDownloadingThis,
                currentProgress,
                downloadItem
              )}
            </Fragment>
          )
        })}
      </div>
    </section>
  )
})
