import type {
  ExtractApiResponse,
  MediaItem,
  ParsedSocialTarget,
  SocialPlatform,
  SocialPost,
} from "../../shared/types.ts"
import { getPlatformLabel } from "../../shared/platforms.ts"
import { sortVideoFormats } from "../../shared/videoFormat.ts"
import {
  isValidXStatusPayload,
  normalizeXPayload,
} from "../../shared/normalizers/x.ts"

const X_MIRROR_ENDPOINTS = [
  "https://api.fxtwitter.com/2/status/",
  "https://api.fxtwitter.com/i/status/",
] as const

export function toInlineProxyUrl(url: string): string {
  return `/api/proxy?url=${encodeURIComponent(url)}&inline=1`
}

export async function fetchXDirect(id: string): Promise<SocialPost> {
  const controller = new AbortController()
  const { signal } = controller

  const fetchEndpoint = async (base: string): Promise<SocialPost> => {
    const endpoint = `${base}${id}`
    const res = await fetch(endpoint, { signal })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} @ ${endpoint}`)
    }
    const json: unknown = await res.json()
    if (!isValidXStatusPayload(json)) {
      throw new Error(`Invalid payload from ${endpoint}`)
    }
    return normalizeXPayload(id, json, endpoint)
  }

  try {
    const result = await Promise.any(
      X_MIRROR_ENDPOINTS.map((base) => fetchEndpoint(base))
    )
    // Abort slower mirror immediately once the fastest mirror succeeds
    controller.abort()
    return result
  } catch {
    throw new Error(
      "Cannot fetch post data (post is private, deleted, or API rate limited)."
    )
  }
}

export async function fetchFromExtractApi(
  target: ParsedSocialTarget
): Promise<SocialPost> {
  const res = await fetch(
    `/api/extract?url=${encodeURIComponent(target.canonicalUrl)}`
  )
  const payload = (await res
    .json()
    .catch(() => null)) as ExtractApiResponse | null

  if (!res.ok || !payload?.success || !payload.data) {
    throw new Error(
      payload?.error ||
        `Cannot fetch ${getPlatformLabel(target.platform)} post data.`
    )
  }

  const raw = payload.data
  const items: MediaItem[] = raw.items.map((item) => {
    if (item.type !== "video") {
      return item
    }
    const formats = sortVideoFormats(item.formats || [])
    return {
      ...item,
      url: formats[0]?.url || item.url,
      formats,
    }
  })

  return {
    ...raw,
    items,
  }
}

type PostFetcher = (target: ParsedSocialTarget) => Promise<SocialPost>

const PLATFORM_FETCHERS: Record<SocialPlatform, PostFetcher> = {
  x: async (target) => {
    try {
      return await fetchXDirect(target.id)
    } catch {
      return await fetchFromExtractApi(target)
    }
  },
  instagram: fetchFromExtractApi,
  threads: fetchFromExtractApi,
}

export async function fetchSocialPost(
  target: ParsedSocialTarget
): Promise<SocialPost> {
  const fetcher = PLATFORM_FETCHERS[target.platform] ?? fetchFromExtractApi
  return fetcher(target)
}
