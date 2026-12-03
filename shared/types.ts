export type SocialPlatform = "x" | "instagram" | "threads"

export type MediaType = "image" | "video" | "external"

export interface RawVideoFormat {
  url: string
  width?: number
  height?: number
  bitrate?: number
  size?: number
  quality?: string
  container?: string
}

export interface VideoFormat extends RawVideoFormat {
  label: string
  resP?: string
  tag?: string
}

export interface MediaItem {
  id: string
  type: MediaType
  url: string
  thumb: string
  formats?: VideoFormat[]
}

export interface SocialPost {
  platform: SocialPlatform
  id: string
  author: string
  authorHandle?: string
  avatar?: string
  text: string
  created?: string
  rawUrl: string
  items: MediaItem[]
  endpoint: string
}

export interface ParsedSocialTarget {
  platform: SocialPlatform
  id: string
  cacheKey: string
  canonicalUrl: string
}

export interface ExtractApiResponse {
  success?: boolean
  error?: string
  data?: SocialPost
}
