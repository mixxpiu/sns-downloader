import type { IncomingMessage, ServerResponse } from "node:http"
import { Readable } from "node:stream"
import type { ReadableStream as NodeReadableStream } from "node:stream/web"
import { isAllowedCdnUrl } from "./_lib/cdn.ts"

const MAX_REDIRECT_HOPS = 5
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308])

function sanitizeFilename(name: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120)
  return cleaned || "media"
}

function sendError(
  res: ServerResponse,
  statusCode: number,
  message: string
): void {
  res.statusCode = statusCode
  res.setHeader("Content-Type", "application/json; charset=utf-8")
  res.end(JSON.stringify({ success: false, error: message }))
}

async function fetchWithValidatedRedirects(
  initialUrl: URL,
  method: string,
  headers: Record<string, string>,
  signal: AbortSignal
): Promise<Response> {
  let currentUrl = initialUrl

  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop++) {
    const upstream = await fetch(currentUrl.toString(), {
      method,
      headers,
      redirect: "manual",
      signal,
    })

    if (!REDIRECT_STATUSES.has(upstream.status)) {
      return upstream
    }

    const location = upstream.headers.get("location")
    await upstream.body?.cancel().catch(() => {})

    if (!location) {
      throw new Error("Upstream redirect missing Location header")
    }

    let resolvedUrl: string
    try {
      resolvedUrl = new URL(location, currentUrl).toString()
    } catch {
      throw new Error("Invalid upstream redirect URL")
    }

    const allowedNext = isAllowedCdnUrl(resolvedUrl)
    if (!allowedNext) {
      throw new Error("Disallowed upstream redirect target")
    }

    currentUrl = allowedNext
  }

  throw new Error("Too many upstream redirects")
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    sendError(res, 405, "Method not allowed")
    return
  }

  const requestUrl = new URL(req.url || "/", "http://localhost")
  const rawTarget = requestUrl.searchParams.get("url")?.trim() || ""
  const inline = requestUrl.searchParams.get("inline") === "1"
  const filename = sanitizeFilename(
    requestUrl.searchParams.get("filename")?.trim() || "download"
  )

  const targetUrl = isAllowedCdnUrl(rawTarget)
  if (!targetUrl) {
    sendError(res, 400, "Invalid or unsupported media CDN URL")
    return
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 25000)

  try {
    const headers: Record<string, string> = {
      "user-agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    }
    if (typeof req.headers.range === "string" && req.headers.range) {
      headers.range = req.headers.range
    }

    const upstream = await fetchWithValidatedRedirects(
      targetUrl,
      req.method,
      headers,
      controller.signal
    )

    if (!upstream.ok) {
      sendError(res, upstream.status || 502, "Failed to fetch upstream media")
      return
    }

    const contentType =
      upstream.headers.get("content-type") || "application/octet-stream"
    const contentLength = upstream.headers.get("content-length")
    const contentRange = upstream.headers.get("content-range")
    const acceptRanges = upstream.headers.get("accept-ranges") || "bytes"

    res.statusCode = upstream.status
    res.setHeader("Content-Type", contentType)
    res.setHeader("Accept-Ranges", acceptRanges)
    if (contentLength) {
      res.setHeader("Content-Length", contentLength)
    }
    if (contentRange) {
      res.setHeader("Content-Range", contentRange)
    }
    if (!inline) {
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`)
    }
    res.setHeader("Cache-Control", "no-store")

    if (req.method === "HEAD" || !upstream.body) {
      res.end()
      return
    }

    await new Promise<void>((resolve, reject) => {
      const nodeStream = Readable.fromWeb(
        upstream.body as unknown as NodeReadableStream
      )
      nodeStream.on("error", reject)
      res.on("error", reject)
      res.on("finish", resolve)
      nodeStream.pipe(res)
    })
  } catch (err) {
    if (!res.headersSent) {
      const message =
        err instanceof Error ? err.message : "Media proxy request failed"
      sendError(res, 502, message)
    } else if (!res.writableEnded) {
      res.end()
    }
  } finally {
    clearTimeout(timer)
  }
}
