import { memo, useCallback, useRef, useState } from "react"
import { Button } from "@ui-sdk/react/button"
import { Input, InputClear, InputGroup } from "@ui-sdk/react/input"
import { Popover } from "@ui-sdk/react/popover"
import { ClipboardPaste, Loader2, X } from "lucide-react"
import { parseSocialUrl } from "../../../shared/platforms.ts"
import type { SearchHistoryItem } from "@/utils/history"
import { SearchHistoryDropdown } from "./SearchHistoryDropdown"

export interface PostInputBarProps {
  isLoading: boolean
  history: SearchHistoryItem[]
  onAnalyze: (url: string) => void
  onRemoveHistoryItem: (id: string) => void
  onClearAllHistory: () => void
}

export const PostInputBar = memo(function PostInputBar({
  isLoading,
  history,
  onAnalyze,
  onRemoveHistoryItem,
  onClearAllHistory,
}: PostInputBarProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [anchorEl, setAnchorEl] = useState<HTMLDivElement | null>(null)
  const [urlInput, setUrlInput] = useState("")
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)

  const openHistoryIfReady = useCallback(
    (value: string) => {
      if (!value.trim() && history.length > 0) {
        setIsHistoryOpen(true)
      }
    },
    [history.length]
  )

  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText()
      const trimmed = text?.trim()
      if (trimmed) {
        setUrlInput(trimmed)
        setIsHistoryOpen(false)
        onAnalyze(trimmed)
      } else {
        inputRef.current?.focus()
      }
    } catch {
      inputRef.current?.focus()
    }
  }, [onAnalyze])

  const handleNativePaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      const pastedText = e.clipboardData.getData("text")?.trim()
      if (pastedText && parseSocialUrl(pastedText)) {
        e.preventDefault()
        setUrlInput(pastedText)
        setIsHistoryOpen(false)
        onAnalyze(pastedText)
      }
    },
    [onAnalyze]
  )

  const handleSubmit = useCallback(() => {
    setIsHistoryOpen(false)
    onAnalyze(urlInput)
  }, [onAnalyze, urlInput])

  const handleSelectHistory = useCallback(
    (url: string) => {
      setUrlInput(url)
      setIsHistoryOpen(false)
      onAnalyze(url)
    },
    [onAnalyze]
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault()
        handleSubmit()
      } else if (e.key === "Escape" && isHistoryOpen) {
        e.preventDefault()
        setIsHistoryOpen(false)
      }
    },
    [handleSubmit, isHistoryOpen]
  )

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        openHistoryIfReady(urlInput)
      } else {
        setIsHistoryOpen(false)
      }
    },
    [openHistoryIfReady, urlInput]
  )

  const isInputEmpty = !urlInput.trim()
  const shouldShowHistory = isHistoryOpen && isInputEmpty && history.length > 0

  return (
    <div className="flex flex-col gap-2.5 sm:flex-row">
      <div ref={setAnchorEl} className="relative flex-1">
        <Popover open={shouldShowHistory} onOpenChange={handleOpenChange}>
          <InputGroup className="h-11 w-full rounded-md border-input ps-3 pe-1.5 text-base dark:bg-input/30">
            <Input
              ref={inputRef}
              type="text"
              name="sns-downloader-url"
              aria-label="Social post link"
              placeholder="Paste X, Instagram, or Threads link..."
              value={urlInput}
              onValueChange={(val) => {
                setUrlInput(val)
                if (val.trim()) {
                  setIsHistoryOpen(false)
                } else {
                  openHistoryIfReady(val)
                }
              }}
              onPaste={handleNativePaste}
              onFocus={() => openHistoryIfReady(urlInput)}
              onClick={() => openHistoryIfReady(urlInput)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              data-lpignore="true"
              data-1p-ignore="true"
              className="min-w-0 text-base placeholder:text-sm"
            />
            {urlInput ? (
              <InputClear
                title="Clear link"
                disabled={isLoading}
                className="inline-flex h-8 w-auto shrink-0 items-center gap-1.5 rounded-md border-0 bg-transparent px-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
                Clear
              </InputClear>
            ) : (
              <Button
                onClick={handlePaste}
                disabled={isLoading}
                title="Paste from clipboard"
                className="h-8 w-auto shrink-0 border-transparent bg-transparent px-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ClipboardPaste className="size-4" aria-hidden="true" />
                Paste
              </Button>
            )}
          </InputGroup>

          <SearchHistoryDropdown
            anchor={anchorEl}
            history={history}
            onSelect={handleSelectHistory}
            onRemoveItem={onRemoveHistoryItem}
            onClearAll={onClearAllHistory}
          />
        </Popover>
      </div>

      <Button
        data-variant="solid"
        className="h-11 px-6 text-base font-medium"
        onClick={handleSubmit}
        disabled={isLoading || isInputEmpty}
      >
        {isLoading ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Analyzing...
          </>
        ) : (
          "Analyze"
        )}
      </Button>
    </div>
  )
})
