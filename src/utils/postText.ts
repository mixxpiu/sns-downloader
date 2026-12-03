export type PostTextSegment =
  | { kind: "text"; key: string; text: string }
  | {
      kind: "link"
      key: string
      url: string
      display: string
      trailingPunct: string
    }

const URL_SPLIT_REGEX = /(https?:\/\/[^\s]+)/g
const TRAILING_PUNCT_REGEX = /[.,!?;:)\]]+$/

export function formatDisplayUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl)
    const host = parsed.hostname.replace(/^www\./, "")
    const pathname = parsed.pathname

    if (pathname === "/" || !pathname) {
      return host
    }

    const fullPath = pathname + (parsed.search || "")
    if (fullPath.length <= 25) {
      return `${host}${fullPath}`
    }

    const segments = pathname.split("/").filter(Boolean)
    if (segments.length >= 2) {
      return `${host}/${segments[0]}/${segments[1]}...`
    }
    if (segments.length === 1) {
      const seg = segments[0]!.slice(0, 15)
      return `${host}/${seg}...`
    }

    return `${host}${pathname.slice(0, 18)}...`
  } catch {
    const clean = rawUrl.replace(/^https?:\/\/(www\.)?/, "")
    if (clean.length > 32) {
      return `${clean.slice(0, 30)}...`
    }
    return clean
  }
}

export function parsePostTextSegments(text: string): PostTextSegment[] {
  if (!text) return []

  const segments: PostTextSegment[] = []
  const parts = text.split(URL_SPLIT_REGEX)
  let offset = 0

  for (const part of parts) {
    const start = offset
    offset += part.length
    if (!part) continue

    if (part.startsWith("http://") || part.startsWith("https://")) {
      let url = part
      let trailingPunct = ""
      const matchPunct = TRAILING_PUNCT_REGEX.exec(url)
      if (matchPunct) {
        trailingPunct = matchPunct[0]
        url = url.slice(0, -trailingPunct.length)
      }

      segments.push({
        kind: "link",
        key: `link:${start}:${url}`,
        url,
        display: formatDisplayUrl(url),
        trailingPunct,
      })
    } else {
      segments.push({
        kind: "text",
        key: `text:${start}`,
        text: part,
      })
    }
  }

  return segments
}
