import type {
  MediaItem,
  SocialPlatform,
  SocialPost,
} from "../../shared/types.ts"
import { getPlatformFilePrefix } from "../../shared/platforms.ts"

interface MediaTarget {
  url: string
  filename: string
}

function saveBlobToDisk(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = objectUrl
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000)
}

async function fetchBlobWithProgress(
  targetUrl: string,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  const res = await fetch(targetUrl, { cache: "no-store" })
  if (!res.ok) {
    throw new Error(`Download failed (${res.status})`)
  }

  const contentLength = res.headers.get("content-length")
  const totalBytes = contentLength ? parseInt(contentLength, 10) : 0

  if (totalBytes > 0 && res.body && onProgress) {
    const reader = res.body.getReader()
    const chunks: Uint8Array[] = []
    let receivedBytes = 0

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) {
        chunks.push(value)
        receivedBytes += value.length
        onProgress(Math.min(99, Math.round((receivedBytes / totalBytes) * 100)))
      }
    }
    const blob = new Blob(chunks as BlobPart[])
    onProgress(100)
    return blob
  }

  const blob = await res.blob()
  onProgress?.(100)
  return blob
}

export async function fetchMediaBlob(
  url: string,
  filename: string,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  try {
    return await fetchBlobWithProgress(url, onProgress)
  } catch {
    const proxyUrl = `/api/proxy?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(filename)}`
    return await fetchBlobWithProgress(proxyUrl, onProgress)
  }
}

export async function downloadFile(
  url: string,
  filename: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  try {
    const blob = await fetchMediaBlob(url, filename, onProgress)
    saveBlobToDisk(blob, filename)
  } catch {
    window.open(url, "_blank", "noopener")
  }
}

export function getVideoDownloadFilename(
  postId: string,
  index: number,
  resP?: string,
  height?: number,
  platform?: SocialPlatform
): string {
  const prefix = getPlatformFilePrefix(platform)
  const qualitySuffix = resP ? `_${resP}` : height ? `_${height}p` : ""
  return `${prefix}_${postId}_video_${index + 1}${qualitySuffix}.mp4`
}

export function getImageDownloadFilename(
  postId: string,
  index: number,
  url: string,
  platform?: SocialPlatform
): string {
  const prefix = getPlatformFilePrefix(platform)
  const ext = url.split("?")[0]?.split(".").pop() || "jpg"
  return `${prefix}_${postId}_image_${index + 1}.${ext.slice(0, 4)}`
}

function resolveMediaTarget(
  post: SocialPost,
  item: MediaItem,
  index: number,
  formatIndex = 0
): MediaTarget {
  if (item.type === "video") {
    const format = item.formats?.[formatIndex]
    return {
      url: format?.url || item.url,
      filename: getVideoDownloadFilename(
        post.id,
        index,
        format?.resP,
        format?.height,
        post.platform
      ),
    }
  }

  return {
    url: item.url,
    filename: getImageDownloadFilename(post.id, index, item.url, post.platform),
  }
}

export async function downloadMediaItem(
  post: SocialPost,
  item: MediaItem,
  index: number,
  formatIndex = 0,
  onProgress?: (percent: number) => void
): Promise<void> {
  const { url, filename } = resolveMediaTarget(post, item, index, formatIndex)
  await downloadFile(url, filename, onProgress)
}

export async function downloadAllMediaItems(
  post: SocialPost,
  items: MediaItem[],
  onProgress?: (
    overallPercent: number,
    itemPercents: Record<string, number>
  ) => void
): Promise<void> {
  const totalCount = items.length
  if (totalCount === 0) return

  const itemPercents: Record<string, number> = {}
  for (const item of items) {
    itemPercents[item.id] = 0
  }

  const notifyProgress = () => {
    if (!onProgress) return
    let sum = 0
    for (const item of items) {
      sum += itemPercents[item.id] ?? 0
    }
    const overall = Math.min(99, Math.round(sum / totalCount))
    onProgress(overall, { ...itemPercents })
  }

  notifyProgress()

  const results = await Promise.all(
    items.map(async (item, index) => {
      const { url, filename } = resolveMediaTarget(post, item, index, 0)
      try {
        const blob = await fetchMediaBlob(url, filename, (percent) => {
          itemPercents[item.id] = percent
          notifyProgress()
        })
        return { blob, filename, url }
      } catch {
        itemPercents[item.id] = 100
        notifyProgress()
        return { blob: null, filename, url }
      }
    })
  )

  for (const item of items) {
    itemPercents[item.id] = 100
  }
  onProgress?.(100, { ...itemPercents })

  // Stagger save triggers slightly to avoid browser multi-download blocking
  for (const { blob, filename, url } of results) {
    if (blob) {
      saveBlobToDisk(blob, filename)
    } else {
      window.open(url, "_blank", "noopener")
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
}
