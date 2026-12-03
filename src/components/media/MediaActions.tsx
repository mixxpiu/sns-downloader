import { memo } from "react"
import { Button } from "@ui-sdk/react/button"
import { Toolbar, ToolbarButton, ToolbarLink } from "@ui-sdk/react/toolbar"
import { Check, Copy, Download, ExternalLink, Loader2 } from "lucide-react"
import { useCopyLink } from "@/hooks/useCopyLink"
import { DownloadProgressLabel } from "./DownloadProgressLabel"

export interface MediaActionsProps {
  url: string
  isDownloading: boolean
  downloadProgress?: number | null
  onDownload: () => void
  downloadLabel?: string
  downloadingLabel?: string
}

export const MediaActions = memo(function MediaActions({
  url,
  isDownloading,
  downloadProgress,
  onDownload,
  downloadLabel = "Download",
  downloadingLabel = "Downloading...",
}: MediaActionsProps) {
  const { isCopied, copyLink } = useCopyLink()

  return (
    <div className="flex items-center gap-2">
      <Button
        data-variant="solid"
        data-agent-confirm="Downloads this media file to your device"
        onClick={onDownload}
        disabled={isDownloading}
        className="h-9 px-3"
      >
        {isDownloading ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="size-4" aria-hidden="true" />
        )}
        <DownloadProgressLabel
          isDownloading={isDownloading}
          progress={downloadProgress}
          idleLabel={downloadLabel}
          loadingLabel={downloadingLabel}
        />
      </Button>

      <Toolbar aria-label="Media link actions">
        <ToolbarButton
          onClick={() => copyLink(url)}
          title="Copy link"
          aria-label="Copy link"
        >
          {isCopied ? (
            <Check className="size-4 text-emerald-500" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
        </ToolbarButton>
        <ToolbarLink
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          title="Open in new tab"
          aria-label="Open link in new tab"
          className="no-underline"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
        </ToolbarLink>
      </Toolbar>
    </div>
  )
})
