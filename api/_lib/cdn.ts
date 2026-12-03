export const ALL_MEDIA_CDN_SUFFIXES = [
  ".fbcdn.net",
  ".cdninstagram.com",
  ".twimg.com",
] as const

export const META_CDN_SUFFIXES = [".fbcdn.net", ".cdninstagram.com"] as const

/**
 * Validates that a URL uses HTTPS and points to one of the trusted CDN suffixes.
 */
export function isAllowedCdnUrl(
  rawUrl: string,
  suffixes: readonly string[] = ALL_MEDIA_CDN_SUFFIXES
): URL | null {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    return null
  }

  if (parsed.protocol !== "https:") return null
  const host = parsed.hostname.toLowerCase()
  const isAllowed = suffixes.some(
    (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
  )
  return isAllowed ? parsed : null
}
