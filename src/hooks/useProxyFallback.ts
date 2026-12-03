import { useCallback, useState } from "react"
import { toInlineProxyUrl } from "@/services/postApi"

/**
 * Falls back an external HTTPS media URL to the same-origin `/api/proxy`
 * inline stream when direct loading in the browser errors (e.g. CORP/CORS block).
 */
export function useProxyFallback(url?: string): {
  effectiveUrl: string
  handleError: () => void
} {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const rawUrl = url ?? ""
  const effectiveUrl =
    rawUrl && failedUrl === rawUrl && rawUrl.startsWith("https://")
      ? toInlineProxyUrl(rawUrl)
      : rawUrl

  const handleError = useCallback(() => {
    if (rawUrl && failedUrl !== rawUrl && rawUrl.startsWith("https://")) {
      setFailedUrl(rawUrl)
    }
  }, [failedUrl, rawUrl])

  return { effectiveUrl, handleError }
}
