import { memo } from "react"

export const SiteFooter = memo(function SiteFooter() {
  return (
    <footer className="border-t border-border py-5 text-xs text-muted-foreground">
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-2 px-4 sm:flex-row">
        <p>
          SNS Downloader - Free video &amp; photo downloader for X (Twitter),
          Instagram, and Threads.
        </p>
        <a
          href="https://github.com/yngpiu/x-downloader"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          GitHub
        </a>
      </div>
    </footer>
  )
})
