import type { ParsedSocialTarget, SocialPlatform } from "./types.ts"

export interface PlatformDefinition {
  id: SocialPlatform
  label: string
  filePrefix: string
  parseUrl: (url: URL, rawInput: string) => ParsedSocialTarget | null
}

const TWEET_ID_ONLY_REGEX = /^\d{2,25}$/
const STATUS_URL_REGEX = /\/status\/(\d{2,25})/i
const SHORTCODE_REGEX = /^[A-Za-z0-9_-]{4,64}$/

const X_EXACT_HOSTS = new Set([
  "x.com",
  "twitter.com",
  "fxtwitter.com",
  "vxtwitter.com",
  "fixupx.com",
  "fixvx.com",
])

function normalizeHost(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, "")
}

function isXHost(host: string): boolean {
  return (
    X_EXACT_HOSTS.has(host) ||
    host.endsWith(".x.com") ||
    host.endsWith(".twitter.com")
  )
}

export function parseXUrl(
  parsed: URL | null,
  trimmed: string
): ParsedSocialTarget | null {
  if (TWEET_ID_ONLY_REGEX.test(trimmed)) {
    return {
      platform: "x",
      id: trimmed,
      cacheKey: `x:${trimmed}`,
      canonicalUrl: `https://x.com/i/status/${trimmed}`,
    }
  }

  if (!parsed) return null

  const host = normalizeHost(parsed.hostname)
  if (!isXHost(host)) return null

  const match = STATUS_URL_REGEX.exec(parsed.pathname)
  const id = match?.[1]
  if (!id) return null

  return {
    platform: "x",
    id,
    cacheKey: `x:${id}`,
    canonicalUrl: `https://x.com/i/status/${id}`,
  }
}

export function parseInstagramUrl(parsed: URL): ParsedSocialTarget | null {
  const host = normalizeHost(parsed.hostname)
  if (host !== "instagram.com" && host !== "instagr.am") return null

  const segments = parsed.pathname.split("/").filter(Boolean)
  let kind = segments[0]?.toLowerCase()
  let shortcode = segments[1]

  if (
    segments.length >= 3 &&
    !["p", "reel", "reels", "tv", "stories"].includes(kind ?? "")
  ) {
    kind = segments[1]?.toLowerCase()
    shortcode = segments[2]
  }

  if (
    (kind === "p" || kind === "reel" || kind === "reels" || kind === "tv") &&
    shortcode &&
    SHORTCODE_REGEX.test(shortcode)
  ) {
    const normalizedKind = kind === "reels" ? "reel" : kind
    return {
      platform: "instagram",
      id: shortcode,
      cacheKey: `instagram:${shortcode}`,
      canonicalUrl: `https://www.instagram.com/${normalizedKind}/${shortcode}/`,
    }
  }

  return null
}

export function parseThreadsUrl(parsed: URL): ParsedSocialTarget | null {
  const host = normalizeHost(parsed.hostname)
  if (host !== "threads.net" && host !== "threads.com") return null

  const segments = parsed.pathname.split("/").filter(Boolean)
  if (
    segments.length >= 3 &&
    segments[0]?.startsWith("@") &&
    segments[1]?.toLowerCase() === "post" &&
    segments[2] &&
    SHORTCODE_REGEX.test(segments[2])
  ) {
    return {
      platform: "threads",
      id: segments[2],
      cacheKey: `threads:${segments[2]}`,
      canonicalUrl: `https://www.threads.com/${segments[0]}/post/${segments[2]}`,
    }
  }

  const kind = segments[0]?.toLowerCase()
  if (
    segments.length >= 2 &&
    (kind === "t" || kind === "share") &&
    segments[1] &&
    SHORTCODE_REGEX.test(segments[1])
  ) {
    return {
      platform: "threads",
      id: segments[1],
      cacheKey: `threads:${segments[1]}`,
      canonicalUrl: `https://www.threads.com/${kind}/${segments[1]}`,
    }
  }

  return null
}

export const PLATFORM_REGISTRY: Record<SocialPlatform, PlatformDefinition> = {
  x: {
    id: "x",
    label: "X",
    filePrefix: "x",
    parseUrl: (url, rawInput) => parseXUrl(url, rawInput),
  },
  instagram: {
    id: "instagram",
    label: "Instagram",
    filePrefix: "ig",
    parseUrl: (url) => parseInstagramUrl(url),
  },
  threads: {
    id: "threads",
    label: "Threads",
    filePrefix: "threads",
    parseUrl: (url) => parseThreadsUrl(url),
  },
}

export const PLATFORM_LIST: readonly PlatformDefinition[] = [
  PLATFORM_REGISTRY.x,
  PLATFORM_REGISTRY.instagram,
  PLATFORM_REGISTRY.threads,
]

export function parseSocialUrl(input: string): ParsedSocialTarget | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  const rawX = parseXUrl(null, trimmed)
  if (rawX) return rawX

  let parsed: URL
  try {
    parsed = new URL(
      /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    )
  } catch {
    return null
  }

  for (const platform of PLATFORM_LIST) {
    const target = platform.parseUrl(parsed, trimmed)
    if (target) return target
  }

  return null
}

export function getPlatformLabel(platform?: SocialPlatform): string {
  return (platform ? PLATFORM_REGISTRY[platform]?.label : undefined) ?? "X"
}

export function getPlatformFilePrefix(platform?: SocialPlatform): string {
  return (platform ? PLATFORM_REGISTRY[platform]?.filePrefix : undefined) ?? "x"
}
