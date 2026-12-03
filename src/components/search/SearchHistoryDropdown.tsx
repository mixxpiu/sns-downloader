import { memo } from "react"
import { Button } from "@ui-sdk/react/button"
import { PopoverContent } from "@ui-sdk/react/popover"
import { History } from "lucide-react"
import type { SearchHistoryItem } from "@/utils/history"
import { SearchHistoryItemRow } from "./SearchHistoryItemRow"

export interface SearchHistoryDropdownProps {
  anchor: HTMLElement | null
  history: SearchHistoryItem[]
  onSelect: (url: string) => void
  onRemoveItem: (id: string) => void
  onClearAll: () => void
}

export const SearchHistoryDropdown = memo(function SearchHistoryDropdown({
  anchor,
  history,
  onSelect,
  onRemoveItem,
  onClearAll,
}: SearchHistoryDropdownProps) {
  if (history.length === 0) return null

  return (
    <PopoverContent
      anchor={anchor}
      align="start"
      side="bottom"
      sideOffset={6}
      initialFocus="none"
      finalFocus="none"
      aria-label="Search history"
      className="z-50 w-(--anchor-width) max-w-none min-w-[320px] gap-0 overflow-hidden rounded-xl border-border bg-popover p-0 shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-border bg-muted/30 px-3 py-2">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <History className="size-3.5" aria-hidden="true" />
          <span className="text-xs font-semibold">
            Search history ({history.length})
          </span>
        </div>
        <Button
          data-agent-confirm="Clears all saved search history"
          onClick={(e) => {
            e.stopPropagation()
            onClearAll()
          }}
          className="h-6 border-transparent bg-transparent px-2 text-xs text-muted-foreground hover:bg-muted hover:text-destructive"
        >
          Clear all
        </Button>
      </div>

      <ul className="max-h-80 divide-y divide-border/40 overflow-y-auto overscroll-contain">
        {history.map((item) => (
          <SearchHistoryItemRow
            key={`${item.platform ?? "x"}:${item.id}`}
            item={item}
            onSelect={onSelect}
            onRemoveItem={onRemoveItem}
          />
        ))}
      </ul>
    </PopoverContent>
  )
})
