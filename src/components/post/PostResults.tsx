import { memo, useMemo } from "react"
import { Film, ImageIcon } from "lucide-react"
import { ExternalLinksSection } from "@/components/media/ExternalLinksSection"
import { MediaSection } from "@/components/media/MediaSection"
import { PhotoCard } from "@/components/media/PhotoCard"
import { VideoCard } from "@/components/media/VideoCard"
import type { TranslationSettings } from "@/utils/translationSettings"
import type { MediaItem, SocialPost } from "../../../shared/types.ts"
import { PostHeaderCard } from "./PostHeaderCard"

const videoSectionIcon = (
  <Film className="size-4 text-primary" aria-hidden="true" />
)

const photoSectionIcon = (
  <ImageIcon className="size-4 text-primary" aria-hidden="true" />
)

type DownloadItemFn = (
  item: MediaItem,
  index: number,
  formatIndex?: number
) => void

function renderVideoCard(
  item: MediaItem,
  index: number,
  isDownloading: boolean,
  downloadProgress: number | null,
  onDownloadItem: DownloadItemFn
) {
  return (
    <VideoCard
      item={item}
      index={index}
      isDownloading={isDownloading}
      downloadProgress={downloadProgress}
      onDownload={onDownloadItem}
    />
  )
}

function renderPhotoCard(
  item: MediaItem,
  index: number,
  isDownloading: boolean,
  downloadProgress: number | null,
  onDownloadItem: DownloadItemFn
) {
  return (
    <PhotoCard
      item={item}
      index={index}
      isDownloading={isDownloading}
      downloadProgress={downloadProgress}
      onDownload={onDownloadItem}
    />
  )
}

export interface PostResultsProps {
  post: SocialPost
  translationSettings: TranslationSettings
  onUpdateTranslationSettings: (settings: TranslationSettings) => void
}

export const PostResults = memo(function PostResults({
  post,
  translationSettings,
  onUpdateTranslationSettings,
}: PostResultsProps) {
  const { videos, photos, externals } = useMemo(() => {
    const v: MediaItem[] = []
    const p: MediaItem[] = []
    const e: MediaItem[] = []
    for (const item of post.items) {
      if (item.type === "video") v.push(item)
      else if (item.type === "image") p.push(item)
      else if (item.type === "external") e.push(item)
    }
    return { videos: v, photos: p, externals: e }
  }, [post.items])

  return (
    <div className="flex flex-col gap-6 pt-1">
      <PostHeaderCard
        post={post}
        translationSettings={translationSettings}
        onUpdateTranslationSettings={onUpdateTranslationSettings}
      />

      <MediaSection
        post={post}
        title="Video"
        icon={videoSectionIcon}
        items={videos}
        downloadAllLabel="Download all videos"
        downloadAllConfirm="Downloads all videos from this post to your device"
        renderCard={renderVideoCard}
      />

      <MediaSection
        post={post}
        title="Images"
        icon={photoSectionIcon}
        items={photos}
        downloadAllLabel="Download all images"
        downloadAllConfirm="Downloads all images from this post to your device"
        renderCard={renderPhotoCard}
      />

      <ExternalLinksSection externals={externals} />
    </div>
  )
})
