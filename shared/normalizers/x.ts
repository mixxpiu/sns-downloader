import type { MediaItem, RawVideoFormat, SocialPost } from "../types.ts"
import { sortVideoFormats } from "../videoFormat.ts"

const MP4_REGEX = /\.mp4/i

export interface RawXPhoto {
  url?: string
  type?: string
}

export interface RawXVideo {
  formats?: Array<Partial<RawVideoFormat> | null | undefined>
  url?: string
  transcode_url?: string
  thumbnail_url?: string
}

export interface RawXLegacyMedia {
  type?: string
  url?: string
  thumbnail_url?: string
}

export interface RawXStatusPayload {
  status?: {
    author?: {
      name?: string
      screen_name?: string
      avatar_url?: string
    }
    text?: string
    created_at?: string
    url?: string
    media?: {
      photos?: RawXPhoto[]
      videos?: RawXVideo[]
      external?: {
        url?: string
        thumbnail_url?: string
      }
    }
  }
  tweetID?: string
  author?: {
    avatar_url?: string
  }
  user_name?: string
  user_screen_name?: string
  user_profile_image_url?: string
  media_extended?: RawXLegacyMedia[]
  mediaURLs?: string[]
  text?: string
  date?: string
  tweetURL?: string
}

function upgradeTwimgPhotoUrl(url: string, isMediaVideo: boolean): string {
  if (!isMediaVideo && url.includes("pbs.twimg.com") && !url.includes("?")) {
    return `${url}?format=jpg&name=orig`
  }
  return url
}

export function isValidXStatusPayload(
  json: unknown
): json is RawXStatusPayload {
  if (!json || typeof json !== "object") return false
  const payload = json as RawXStatusPayload
  return Boolean(
    payload.status ||
    payload.tweetID ||
    payload.mediaURLs ||
    payload.media_extended
  )
}

export function normalizeXPayload(
  id: string,
  json: RawXStatusPayload,
  endpoint: string
): SocialPost {
  if (json.status) {
    const s = json.status
    const items: MediaItem[] = []
    const media = s.media || {}

    const rawPhotos = media.photos || []
    for (let i = 0; i < rawPhotos.length; i++) {
      const p = rawPhotos[i]
      if (!p?.url) continue
      const isGif = p.type === "gif"
      items.push({
        id: `photo_${i}`,
        type: isGif ? "video" : "image",
        url: upgradeTwimgPhotoUrl(p.url, isGif),
        thumb: p.url,
      })
    }

    const rawVideos = media.videos || []
    for (let i = 0; i < rawVideos.length; i++) {
      const v = rawVideos[i]
      if (!v) continue
      const formats = sortVideoFormats(v.formats || [])
      const bestUrl = formats[0]?.url || v.url || v.transcode_url
      if (bestUrl) {
        items.push({
          id: `video_${i}`,
          type: "video",
          url: bestUrl,
          thumb: v.thumbnail_url || "",
          formats,
        })
      }
    }

    if (items.length === 0 && media.external?.url) {
      items.push({
        id: "external_0",
        type: "external",
        url: media.external.url,
        thumb: media.external.thumbnail_url || "",
      })
    }

    return {
      platform: "x",
      id,
      author: s.author?.name || "",
      authorHandle: s.author?.screen_name
        ? `@${s.author.screen_name}`
        : undefined,
      avatar: s.author?.avatar_url || json.author?.avatar_url || undefined,
      text: s.text || "",
      created: s.created_at || "",
      rawUrl: s.url || `https://x.com/i/status/${id}`,
      items,
      endpoint,
    }
  }

  const items: MediaItem[] = []
  const legacyExtended = json.media_extended || []
  for (let i = 0; i < legacyExtended.length; i++) {
    const m = legacyExtended[i]
    if (!m?.url) continue
    const isVid = m.type === "video"
    items.push({
      id: `legacy_${i}`,
      type: isVid ? "video" : "image",
      url: upgradeTwimgPhotoUrl(m.url, isVid),
      thumb: m.thumbnail_url || upgradeTwimgPhotoUrl(m.url, isVid),
    })
  }

  if (items.length === 0 && Array.isArray(json.mediaURLs)) {
    for (let i = 0; i < json.mediaURLs.length; i++) {
      const u = json.mediaURLs[i]
      if (!u) continue
      items.push({
        id: `legacy_url_${i}`,
        type: MP4_REGEX.test(u) ? "video" : "image",
        url: u,
        thumb: u,
      })
    }
  }

  return {
    platform: "x",
    id,
    author: json.user_name || "",
    authorHandle: json.user_screen_name
      ? `@${json.user_screen_name}`
      : undefined,
    avatar: json.user_profile_image_url || undefined,
    text: json.text || "",
    created: json.date || "",
    rawUrl: json.tweetURL || `https://x.com/i/status/${id}`,
    items,
    endpoint,
  }
}
