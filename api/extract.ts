import type { IncomingMessage, ServerResponse } from "node:http"
import { parseSocialUrl } from "../shared/platforms.ts"
import { extractByTarget } from "./_lib/extractors/registry.ts"

function sendJson(
  res: ServerResponse,
  statusCode: number,
  payload: unknown
): void {
  res.statusCode = statusCode
  res.setHeader("Content-Type", "application/json; charset=utf-8")
  res.setHeader(
    "Cache-Control",
    statusCode === 200 ? "s-maxage=300, stale-while-revalidate=60" : "no-store"
  )
  res.end(JSON.stringify(payload))
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  if (req.method !== "GET") {
    sendJson(res, 405, { error: "Method not allowed" })
    return
  }

  const requestUrl = new URL(req.url || "/", "http://localhost")
  const rawUrl = requestUrl.searchParams.get("url")?.trim() || ""

  if (!rawUrl) {
    sendJson(res, 400, { error: "Missing 'url' query parameter" })
    return
  }

  const target = parseSocialUrl(rawUrl)
  if (!target) {
    sendJson(res, 400, {
      success: false,
      error: "Invalid X, Instagram, or Threads post URL.",
    })
    return
  }

  try {
    const data = await extractByTarget(target)
    sendJson(res, 200, { success: true, data })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to extract media"
    const status = message.startsWith("Invalid") ? 400 : 422
    sendJson(res, status, { success: false, error: message })
  }
}
