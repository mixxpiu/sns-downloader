export interface DownloadProgressLabelProps {
  isDownloading: boolean
  progress?: number | null
  idleLabel: string
  loadingLabel?: string
}

export function DownloadProgressLabel({
  isDownloading,
  progress,
  idleLabel,
  loadingLabel = "Downloading...",
}: DownloadProgressLabelProps) {
  if (!isDownloading) {
    return <>{idleLabel}</>
  }

  if (progress !== null && progress !== undefined && progress >= 0) {
    return (
      <span>
        Downloading <span className="tabular-nums">{progress}</span>%
      </span>
    )
  }

  return <>{loadingLabel}</>
}
