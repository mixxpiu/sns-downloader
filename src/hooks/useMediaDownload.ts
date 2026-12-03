import { useCallback, useState } from "react"
import {
  downloadAllMediaItems,
  downloadMediaItem,
} from "@/services/mediaDownload"
import type { MediaItem, SocialPost } from "../../shared/types.ts"

export function useMediaDownload(post: SocialPost) {
  const [downloadingIds, setDownloadingIds] = useState<Record<string, boolean>>(
    {}
  )
  const [itemProgressMap, setItemProgressMap] = useState<
    Record<string, number>
  >({})
  const [isDownloadingAll, setIsDownloadingAll] = useState(false)
  const [batchProgress, setBatchProgress] = useState<number | null>(null)

  const downloadItem = useCallback(
    async (item: MediaItem, index: number, formatIndex = 0) => {
      setDownloadingIds((prev) => ({ ...prev, [item.id]: true }))
      setItemProgressMap((prev) => ({ ...prev, [item.id]: 0 }))

      try {
        await downloadMediaItem(post, item, index, formatIndex, (percent) => {
          setItemProgressMap((prev) => ({ ...prev, [item.id]: percent }))
        })
      } catch {
        // Fallback open-in-tab is handled in downloadFile
      } finally {
        setDownloadingIds((prev) => {
          const next = { ...prev }
          delete next[item.id]
          return next
        })
        setItemProgressMap((prev) => {
          const next = { ...prev }
          delete next[item.id]
          return next
        })
      }
    },
    [post]
  )

  const downloadAll = useCallback(
    async (items: MediaItem[]) => {
      if (items.length === 0) return

      setIsDownloadingAll(true)
      setBatchProgress(0)

      const initialIds: Record<string, boolean> = {}
      const initialPercents: Record<string, number> = {}
      for (const item of items) {
        initialIds[item.id] = true
        initialPercents[item.id] = 0
      }
      setDownloadingIds((prev) => ({ ...prev, ...initialIds }))
      setItemProgressMap((prev) => ({ ...prev, ...initialPercents }))

      try {
        await downloadAllMediaItems(
          post,
          items,
          (overallPercent, itemPercents) => {
            setBatchProgress(overallPercent)
            setItemProgressMap((prev) => ({ ...prev, ...itemPercents }))
          }
        )
      } finally {
        setIsDownloadingAll(false)
        setBatchProgress(null)
        setDownloadingIds((prev) => {
          const next = { ...prev }
          for (const item of items) delete next[item.id]
          return next
        })
        setItemProgressMap((prev) => {
          const next = { ...prev }
          for (const item of items) delete next[item.id]
          return next
        })
      }
    },
    [post]
  )

  return {
    downloadingIds,
    itemProgressMap,
    isDownloadingAll,
    batchProgress,
    downloadItem,
    downloadAll,
  }
}
