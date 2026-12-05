import { parseSocialUrl } from "../../../shared/platforms.ts"
import type { ParsedSocialTarget, SocialPost } from "../../../shared/types.ts"
import {
  CHROME_HEADERS,
  CRAWLER_HEADERS,
  fetchTextWithTimeout,
} from "../http.ts"
import { resolvePostVideoUrls } from "../metaCdn.ts"
import { extractFromOpenGraphHtml } from "./metaOpenGraph.ts"
import { extractFromSjsHtml } from "./metaSjs.ts"

export function resolveTargetFromFinalUrl(
  target: ParsedSocialTarget,
  finalUrl?: string
): ParsedSocialTarget {
  if (!finalUrl) return target
  const reparsed = parseSocialUrl(finalUrl)
  if (reparsed && reparsed.platform === target.platform) {
    return reparsed
  }
  return {
    ...target,
    canonicalUrl: finalUrl,
  }
}

/**
 * Extracts post metadata and media URLs from Instagram or Threads.
 * Uses ScheduledServerJS SSR payload first, falling back to Open Graph crawler metadata.
 */
export async function extractMetaPost(
  target: ParsedSocialTarget
): Promise<SocialPost> {
  // Primary: SSR ScheduledServerJS payload (supports carousels, multiple photos/videos, full metadata)
  try {
    const primary = await fetchTextWithTimeout(
      target.canonicalUrl,
      CHROME_HEADERS
    )
    if (primary.status >= 200 && primary.status < 400 && primary.html) {
      const resolvedTarget = resolveTargetFromFinalUrl(target, primary.finalUrl)
      const sjsPost = extractFromSjsHtml(primary.html, resolvedTarget)
      if (sjsPost) return resolvePostVideoUrls(sjsPost)
    }
  } catch {
    // Fall through to crawler Open Graph fallback
  }

  // Fallback: Open Graph meta tags
  const fallback = await fetchTextWithTimeout(
    target.canonicalUrl,
    CRAWLER_HEADERS
  )
  if (fallback.status >= 200 && fallback.status < 400 && fallback.html) {
    const resolvedTarget = resolveTargetFromFinalUrl(target, fallback.finalUrl)
    const ogPost = extractFromOpenGraphHtml(fallback.html, resolvedTarget)
    if (ogPost) return resolvePostVideoUrls(ogPost)
  }

  const label = target.platform === "instagram" ? "Instagram" : "Threads"
  throw new Error(
    `Could not extract media from this ${label} post (post may be private, deleted, or require login).`
  )
}
