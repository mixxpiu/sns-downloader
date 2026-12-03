import type {
  MediaItem,
  ParsedSocialTarget,
  RawVideoFormat,
  SocialPost,
  VideoFormat,
} from "../../../shared/types.ts"
import { sortVideoFormats } from "../../../shared/videoFormat.ts"

const SJS_SCRIPT_REGEX = /<script[^>]*data-sjs[^>]*>([\s\S]*?)<\/script>/gi

interface RawMediaCandidate {
  url?: string
  width?: number
  height?: number
}

interface RawVideoVersion {
  url?: string
  width?: number
  height?: number
  type?: number
}

interface RawCarouselMedia {
  image_versions2?: { candidates?: RawMediaCandidate[] }
  video_versions?: RawVideoVersion[]
  original_width?: number
  original_height?: number
}

interface RawMetaPost {
  code?: string
  user?: {
    username?: string
    full_name?: string
    profile_pic_url?: string
  }
  caption?: {
    text?: string
  }
  taken_at?: number
  image_versions2?: { candidates?: RawMediaCandidate[] }
  video_versions?: RawVideoVersion[]
  carousel_media?: RawCarouselMedia[]
  original_width?: number
  original_height?: number
}

export function pickBestCandidate(
  candidates?: RawMediaCandidate[]
): RawMediaCandidate | null {
  if (!Array.isArray(candidates) || candidates.length === 0) return null

  let best: RawMediaCandidate | null = null
  let bestArea = -1

  for (const candidate of candidates) {
    if (typeof candidate?.url !== "string" || !candidate.url) continue
    const area = (candidate.width ?? 0) * (candidate.height ?? 0)
    if (area > bestArea) {
      best = candidate
      bestArea = area
    }
  }

  return best
}

function buildVideoFormats(
  videos?: RawVideoVersion[],
  fallbackWidth?: number,
  fallbackHeight?: number
): VideoFormat[] {
  if (!Array.isArray(videos)) return []
  const seen = new Set<string>()
  const rawFormats: RawVideoFormat[] = []

  for (const v of videos) {
    if (!v?.url || seen.has(v.url)) continue
    seen.add(v.url)
    rawFormats.push({
      url: v.url,
      width: v.width ?? fallbackWidth,
      height: v.height ?? fallbackHeight,
      container: "mp4",
    })
  }

  return sortVideoFormats(rawFormats)
}

export function extractMediaFromNode(
  node: RawCarouselMedia,
  prefix: string,
  index: number
): MediaItem | null {
  const bestThumb = pickBestCandidate(node.image_versions2?.candidates)
  const formats = buildVideoFormats(
    node.video_versions,
    node.original_width ?? bestThumb?.width,
    node.original_height ?? bestThumb?.height
  )

  if (formats.length > 0 && formats[0]) {
    return {
      id: `${prefix}_video_${index}`,
      type: "video",
      url: formats[0].url,
      thumb: bestThumb?.url ?? "",
      formats,
    }
  }

  if (bestThumb?.url) {
    return {
      id: `${prefix}_photo_${index}`,
      type: "image",
      url: bestThumb.url,
      thumb: bestThumb.url,
    }
  }

  return null
}

export function findMatchingPostInTree(
  root: unknown,
  targetCode: string
): RawMetaPost | null {
  const queue: unknown[] = [root]
  let head = 0
  let matchingTextPost: RawMetaPost | null = null
  let fallbackWithMedia: RawMetaPost | null = null

  while (head < queue.length) {
    const current = queue[head++]
    if (!current || typeof current !== "object") continue

    if (Array.isArray(current)) {
      for (const item of current) {
        if (item && typeof item === "object") queue.push(item)
      }
      continue
    }

    const record = current as Record<string, unknown>
    const maybePost = record as RawMetaPost
    const hasMedia = Boolean(
      (Array.isArray(maybePost.carousel_media) &&
        maybePost.carousel_media.length > 0) ||
      (Array.isArray(maybePost.video_versions) &&
        maybePost.video_versions.length > 0) ||
      (Array.isArray(maybePost.image_versions2?.candidates) &&
        maybePost.image_versions2.candidates.length > 0)
    )

    if (maybePost.code === targetCode) {
      if (hasMedia) return maybePost
      if (!matchingTextPost && maybePost.user) {
        matchingTextPost = maybePost
      }
    } else if (!fallbackWithMedia && maybePost.code && hasMedia) {
      fallbackWithMedia = maybePost
    }

    for (const val of Object.values(record)) {
      if (val && typeof val === "object") queue.push(val)
    }
  }

  return matchingTextPost ?? fallbackWithMedia
}

export function extractFromSjsHtml(
  html: string,
  target: ParsedSocialTarget
): SocialPost | null {
  for (const match of html.matchAll(SJS_SCRIPT_REGEX)) {
    const raw = match[1]
    if (
      !raw ||
      (!raw.includes("video_versions") &&
        !raw.includes("image_versions2") &&
        !raw.includes("carousel_media") &&
        !raw.includes("thread_items"))
    ) {
      continue
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      continue
    }

    const post = findMatchingPostInTree(parsed, target.id)
    if (!post) continue

    const items: MediaItem[] = []
    if (Array.isArray(post.carousel_media) && post.carousel_media.length > 0) {
      for (let i = 0; i < post.carousel_media.length; i++) {
        const entry = post.carousel_media[i]
        if (!entry) continue
        const mediaItem = extractMediaFromNode(entry, target.platform, i)
        if (mediaItem) items.push(mediaItem)
      }
    } else {
      const single = extractMediaFromNode(post, target.platform, 0)
      if (single) items.push(single)
    }

    if (items.length === 0) continue

    const username = post.user?.username?.trim()
    const fullName = post.user?.full_name?.trim()

    return {
      platform: target.platform,
      id: post.code || target.id,
      author: fullName || username || `${target.platform} user`,
      authorHandle: username ? `@${username}` : undefined,
      avatar: post.user?.profile_pic_url,
      text: post.caption?.text || "",
      created: post.taken_at
        ? new Date(post.taken_at * 1000).toISOString()
        : undefined,
      rawUrl: target.canonicalUrl,
      items,
      endpoint: target.canonicalUrl,
    }
  }

  return null
}
