import type { RawVideoFormat, VideoFormat } from "./types.ts"

const DIMENSIONS_REGEX = /(\d{3,4})x(\d{3,4})/

export function dimsFromUrl(
  url: string
): { width: number; height: number } | null {
  const match = DIMENSIONS_REGEX.exec(url || "")
  return match ? { width: Number(match[1]), height: Number(match[2]) } : null
}

export function getResolutionMeta(
  w?: number,
  h?: number
): { resP: string; tag?: string } | null {
  if (!w && !h) return null
  // Standard resolution is based on the shorter edge min(w, h)
  const base = w && h ? Math.min(w, h) : h || w || 0
  if (!base) return null

  if (base >= 4300) return { resP: "4320p", tag: "8K" }
  if (base >= 2800) return { resP: "2880p", tag: "5K" }
  if (base >= 2000) return { resP: "2160p", tag: "4K" }
  if (base >= 1400) return { resP: "1440p", tag: "2K" }
  if (base >= 1000) return { resP: "1080p", tag: "FHD" }
  if (base >= 700) return { resP: "720p", tag: "HD" }
  if (base >= 460) return { resP: "480p", tag: "SD" }
  if (base >= 340) return { resP: "360p", tag: "SD" }
  if (base >= 220) return { resP: "240p", tag: "SD" }

  return { resP: `${base}p` }
}

export function formatFileSizeMb(sizeBytes?: number): string {
  return sizeBytes ? `${(sizeBytes / 1024 / 1024).toFixed(1)}MB` : ""
}

export function formatVideoOptionLabel(
  format: RawVideoFormat,
  index: number
): { label: string; resP: string; tag?: string } {
  let w = format.width
  let h = format.height
  if (!w || !h) {
    const dims = dimsFromUrl(format.url)
    if (dims) {
      w = dims.width
      h = dims.height
    }
  }

  const meta = getResolutionMeta(w, h)
  const resP =
    meta?.resP || format.quality || (w && h ? `${w}x${h}` : `Ver ${index + 1}`)
  const tag = meta?.tag
  const sizeMb = formatFileSizeMb(format.size)
  const sz = sizeMb ? ` • ${sizeMb}` : ""
  const co = !w && format.container ? ` • ${format.container}` : ""

  return {
    label: `${resP}${sz}${co}`,
    resP,
    tag,
  }
}

function isValidRawFormat(
  format: Partial<RawVideoFormat> | null | undefined
): format is RawVideoFormat {
  return Boolean(format && typeof format.url === "string" && format.url)
}

export function sortVideoFormats(
  formats: ReadonlyArray<Partial<RawVideoFormat> | null | undefined>
): VideoFormat[] {
  const validFormats = formats.filter(isValidRawFormat)
  // Prefer direct MP4 streams over HLS playlists (.m3u8) for browser playback & download
  const mp4List = validFormats.filter(
    (f) => !f.url.includes(".m3u8") && f.container !== "m3u8"
  )
  const targetList = mp4List.length > 0 ? mp4List : validFormats

  const normalized = targetList.map((f) => {
    let w = f.width
    let h = f.height
    if (!w || !h) {
      const dims = dimsFromUrl(f.url)
      if (dims) {
        w = dims.width
        h = dims.height
      }
    }
    return {
      url: f.url,
      width: w,
      height: h,
      bitrate: f.bitrate,
      size: f.size,
      quality: f.quality,
      container: f.container,
    }
  })

  normalized.sort((a, b) => {
    const scoreB = (b.width || 0) * (b.height || 0) || b.bitrate || 0
    const scoreA = (a.width || 0) * (a.height || 0) || a.bitrate || 0
    return scoreB - scoreA
  })

  return normalized.map((f, index) => {
    const formatted = formatVideoOptionLabel(f, index)
    return {
      ...f,
      label: formatted.label,
      resP: formatted.resP,
      tag: formatted.tag,
    }
  })
}
