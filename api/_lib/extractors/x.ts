import {
  isValidXStatusPayload,
  normalizeXPayload,
} from "../../../shared/normalizers/x.ts"
import type { SocialPost } from "../../../shared/types.ts"

const X_API_ENDPOINTS = [
  "https://api.fxtwitter.com/2/status/",
  "https://api.fxtwitter.com/i/status/",
  "https://api.vxtwitter.com/i/status/",
] as const

/**
 * Extracts post metadata and media URLs from X/Twitter using FxTwitter & VxTwitter mirrors.
 */
export async function extractXPost(id: string): Promise<SocialPost> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)

  const fetchMirror = async (base: string): Promise<SocialPost> => {
    const endpoint = `${base}${id}`
    const res = await fetch(endpoint, {
      headers: {
        accept: "application/json",
        "user-agent": "SNS-Downloader/1.0",
      },
      signal: controller.signal,
    })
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
    const result = await Promise.any(X_API_ENDPOINTS.map(fetchMirror))
    controller.abort()
    return result
  } catch {
    throw new Error(
      "Could not extract X post data (post may be private, deleted, or API rate limited)."
    )
  } finally {
    clearTimeout(timer)
  }
}
