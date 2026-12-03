import { memo } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import type { TranslationEngine } from "@/utils/translationSettings"
import { GeminiIcon } from "./GeminiIcon"
import { GoogleTranslateIcon } from "./GoogleTranslateIcon"

const ENGINE_ITEMS = [
  { value: "google", label: "Google Translate" },
  { value: "gemini", label: "Gemini AI" },
]

function EngineOptionBadge({ engine }: { engine: TranslationEngine }) {
  if (engine === "google") {
    return (
      <span className="flex items-center gap-2">
        <GoogleTranslateIcon className="size-3.5 shrink-0 text-blue-500" />
        <span className="font-medium">Google Translate</span>
        <span className="text-xs text-muted-foreground">
          (Fast, less accurate)
        </span>
      </span>
    )
  }

  return (
    <span className="flex items-center gap-2">
      <GeminiIcon className="size-3.5 shrink-0" />
      <span className="font-medium">Gemini AI</span>
      <span className="text-xs text-muted-foreground">
        (Slower, more accurate)
      </span>
    </span>
  )
}

export interface TranslationEngineSelectProps {
  value: TranslationEngine
  onValueChange: (engine: TranslationEngine) => void
}

export const TranslationEngineSelect = memo(function TranslationEngineSelect({
  value,
  onValueChange,
}: TranslationEngineSelectProps) {
  return (
    <Select
      items={ENGINE_ITEMS}
      value={value}
      onValueChange={(val) => {
        if (val === "google" || val === "gemini") {
          onValueChange(val)
        }
      }}
    >
      <SelectTrigger className="h-9 w-full">
        <SelectValue placeholder="Select translation engine">
          <EngineOptionBadge engine={value} />
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="google" label="Google Translate">
          <EngineOptionBadge engine="google" />
          <SelectItemIndicator />
        </SelectItem>
        <SelectItem value="gemini" label="Gemini AI">
          <EngineOptionBadge engine="gemini" />
          <SelectItemIndicator />
        </SelectItem>
      </SelectContent>
    </Select>
  )
})
