import type {
  MediaItem,
  ParsedSocialTarget,
  SocialPost,
} from "../../../shared/types.ts"
import { sortVideoFormats } from "../../../shared/videoFormat.ts"

const META_TAG_REGEX = /<meta\s+([^>]+)>/gi
const META_KEY_REGEX = /(?:property|name)=["']([^"']+)["']/i
const META_CONTENT_REGEX = /content=["']([^"']*)["']/i
const TWITTER_AUTHOR_REGEX = /^(.+?)\s*\((@[^)]+)\)\s*•/
const OG_ON_PLATFORM_REGEX = /^(.+?)\s+on\s+(?:Instagram|Threads):/i
const OG_QUOTED_TEXT_REGEX = /:\s*"([\s\S]*)"$/

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = Number(dec)
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : _
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const cp = parseInt(hex, 16)
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : _
    })
}

export function extractMetaTagMap(html: string): Map<string, string> {
  const map = new Map<string, string>()

  for (const match of html.matchAll(META_TAG_REGEX)) {
    const attrs = match[1] ?? ""
    const keyMatch = META_KEY_REGEX.exec(attrs)
    const contentMatch = META_CONTENT_REGEX.exec(attrs)
    if (keyMatch?.[1] && contentMatch?.[1] !== undefined) {
      const key = keyMatch[1].toLowerCase()
      if (!map.has(key)) {
        map.set(key, decodeHtmlEntities(contentMatch[1]))
      }
    }
  }

  return map
}

export function extractFromOpenGraphHtml(
  html: string,
  target: ParsedSocialTarget
): SocialPost | null {
  const meta = extractMetaTagMap(html)
  const videoUrl = meta.get("og:video:secure_url") || meta.get("og:video")
  const imageUrl = meta.get("og:image") || meta.get("twitter:image")

  if (!videoUrl && !imageUrl) return null

  const items: MediaItem[] = []
  if (videoUrl) {
    const width = Number(meta.get("og:video:width")) || undefined
    const height = Number(meta.get("og:video:height")) || undefined
    const formats = sortVideoFormats([
      {
        url: videoUrl,
        width,
        height,
        container: "mp4",
      },
    ])
    items.push({
      id: `${target.platform}_og_video_0`,
      type: "video",
      url: formats[0]?.url || videoUrl,
      thumb: imageUrl || "",
      formats,
    })
  } else if (imageUrl) {
    // Avoid picking generic platform logo avatars when post has no real image
    if (imageUrl.includes("rsrc.php")) return null
    items.push({
      id: `${target.platform}_og_photo_0`,
      type: "image",
      url: imageUrl,
      thumb: imageUrl,
    })
  }

  const twitterTitle = meta.get("twitter:title") || ""
  const ogTitle = meta.get("og:title") || ""
  const ogDescription =
    meta.get("og:description") || meta.get("description") || ""

  // e.g. "Vitor Souza (@humorezoeirabr) • Instagram video"
  const authorMatch = TWITTER_AUTHOR_REGEX.exec(twitterTitle)
  let author = authorMatch?.[1]?.trim() || ""
  const authorHandle = authorMatch?.[2]?.trim()

  if (!author) {
    const onPlatformMatch = OG_ON_PLATFORM_REGEX.exec(ogTitle)
    author = onPlatformMatch?.[1]?.trim() || ""
  }

  let text = ""
  const quotedMatch = OG_QUOTED_TEXT_REGEX.exec(ogTitle)
  if (quotedMatch?.[1]) {
    text = quotedMatch[1]
  } else if (ogDescription) {
    text = ogDescription
  }

  return {
    platform: target.platform,
    id: target.id,
    author: author || authorHandle || `${target.platform} post`,
    authorHandle,
    text,
    rawUrl: meta.get("og:url") || target.canonicalUrl,
    items,
    endpoint: target.canonicalUrl,
  }
}
