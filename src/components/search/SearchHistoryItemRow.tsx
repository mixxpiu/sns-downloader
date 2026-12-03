import { memo } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@ui-sdk/react/avatar"
import { Button } from "@ui-sdk/react/button"
import { X } from "lucide-react"
import { getPlatformLabel } from "../../../shared/platforms.ts"
import { useProxyFallback } from "@/hooks/useProxyFallback"
import type { SearchHistoryItem } from "@/utils/history"

export interface SearchHistoryItemRowProps {
  item: SearchHistoryItem
  onSelect: (url: string) => void
  onRemoveItem: (id: string) => void
}

export const SearchHistoryItemRow = memo(function SearchHistoryItemRow({
  item,
  onSelect,
  onRemoveItem,
}: SearchHistoryItemRowProps) {
  const fallbackInitial = (item.author || "X")[0]?.toUpperCase() ?? "X"
  const { effectiveUrl, handleError } = useProxyFallback(
    item.thumb || item.avatar
  )
  const itemTitle = item.author || item.url

  return (
    <li className="group flex items-center justify-between gap-2 pr-2 transition-colors hover:bg-accent/70">
      <Button
        onClick={() => onSelect(item.url)}
        className="flex h-auto min-w-0 flex-1 items-center justify-start gap-3 rounded-none border-transparent bg-transparent p-2.5 text-left font-normal whitespace-normal hover:bg-transparent"
      >
        <Avatar className="size-12 shrink-0 rounded-lg border border-border/40 bg-muted/60">
          {effectiveUrl ? (
            <AvatarImage
              src={effectiveUrl}
              alt={itemTitle}
              loading="lazy"
              decoding="async"
              onError={handleError}
            />
          ) : null}
          <AvatarFallback className="text-sm font-bold">
            {fallbackInitial}
          </AvatarFallback>
        </Avatar>

        <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
          <span className="flex items-center gap-1.5 overflow-hidden">
            <span className="truncate text-sm font-semibold text-foreground">
              {item.author}
            </span>
            {item.authorHandle ? (
              <span className="shrink-0 truncate text-xs text-muted-foreground">
                {item.authorHandle}
              </span>
            ) : null}
            {item.platform ? (
              <span className="shrink-0 rounded border border-border bg-muted/60 px-1 py-px text-[10px] font-medium text-muted-foreground">
                {getPlatformLabel(item.platform)}
              </span>
            ) : null}
          </span>
          <span className="truncate text-xs leading-normal text-muted-foreground">
            {item.text || item.url}
          </span>
        </span>
      </Button>

      <Button
        title="Remove from history"
        aria-label={`Remove ${itemTitle} from history`}
        data-agent-confirm={`Removes ${itemTitle} from search history`}
        onClick={(e) => {
          e.stopPropagation()
          onRemoveItem(item.id)
        }}
        className="size-7 shrink-0 border-transparent bg-transparent opacity-70 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive"
      >
        <X className="size-3.5" aria-hidden="true" />
      </Button>
    </li>
  )
})
