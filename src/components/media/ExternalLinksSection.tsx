import { memo } from "react"
import { Button } from "@ui-sdk/react/button"
import { ExternalLink } from "lucide-react"
import type { MediaItem } from "../../../shared/types.ts"

export interface ExternalLinksSectionProps {
  externals: MediaItem[]
}

export const ExternalLinksSection = memo(function ExternalLinksSection({
  externals,
}: ExternalLinksSectionProps) {
  if (externals.length === 0) return null

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-muted-foreground">
        External Links
      </h3>
      {externals.map((item) => (
        <article
          key={item.id}
          className="flex flex-row items-center justify-between gap-2 rounded-xl border border-border bg-card p-4 text-sm text-card-foreground shadow-xs"
        >
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate text-primary no-underline hover:underline"
          >
            {item.url}
          </a>
          <Button
            className="no-underline"
            render={
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                title="Open in new tab"
              />
            }
          >
            <ExternalLink className="size-4" aria-hidden="true" />
            Open
          </Button>
        </article>
      ))}
    </div>
  )
})
