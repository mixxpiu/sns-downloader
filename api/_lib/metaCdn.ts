import type { SocialPost } from "../../shared/types.ts"
import { isAllowedCdnUrl, META_CDN_SUFFIXES } from "./cdn.ts"
import { fetchWithTimeout, VIDEO_REDIRECT_HEADERS } from "./http.ts"

/**
 * Some Meta regional CDN edges (*.fna.fbcdn.net) respond to cross-site browser
 * video requests with a 302 redirect carrying `Cross-Origin-Resource-Policy: same-origin`,
 * blocking `<video>` before Chrome follows the redirect. Resolving the `Location` hop
 * server-side yields the direct `scontent.cdninstagram.com` URL that plays natively.
 */
export async function resolveCdnVideoUrl(url: string): Promise<string> {
  if (!isAllowedCdnUrl(url, META_CDN_SUFFIXES)) return url

  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: "HEAD",
        headers: VIDEO_REDIRECT_HEADERS,
        redirect: "manual",
      },
      3000
    )

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location")
      if (location) {
        const resolved = new URL(location, url).toString()
        if (isAllowedCdnUrl(resolved, META_CDN_SUFFIXES)) {
          return resolved
        }
      }
    }
  } catch {
    // Keep original URL on timeout/network failure; client <video> can still fall back to /api/proxy
  }

  return url
}

export async function resolvePostVideoUrls(
  post: SocialPost
): Promise<SocialPost> {
  const cache = new Map<string, Promise<string>>()
  const resolveCached = (url: string): Promise<string> => {
    let pending = cache.get(url)
    if (!pending) {
      pending = resolveCdnVideoUrl(url)
      cache.set(url, pending)
    }
    return pending
  }

  const items = await Promise.all(
    post.items.map(async (item) => {
      if (item.type !== "video") return item
      const [resolvedUrl, resolvedFormats] = await Promise.all([
        resolveCached(item.url),
        item.formats
          ? Promise.all(
              item.formats.map(async (fmt) => ({
                ...fmt,
                url: await resolveCached(fmt.url),
              }))
            )
          : Promise.resolve(undefined),
      ])
      return {
        ...item,
        url: resolvedUrl,
        formats: resolvedFormats,
      }
    })
  )

  return { ...post, items }
}
