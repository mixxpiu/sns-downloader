import { memo, useMemo } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import type { VideoFormat } from "../../../shared/types.ts"
import { formatFileSizeMb } from "../../../shared/videoFormat.ts"

export interface VideoQualitySelectProps {
  formats: VideoFormat[]
  selectedIndex: number
  onSelectIndex: (index: number) => void
}

function formatOptionLabel(format: VideoFormat): string {
  const base = format.resP || format.label
  const tag = format.tag ? ` ${format.tag}` : ""
  const sizeMb = formatFileSizeMb(format.size)
  const size = sizeMb ? ` • ${sizeMb}` : ""
  return `${base}${tag}${size}`
}

function renderFormatLabel(format?: VideoFormat) {
  if (!format) return "Quality"

  const sizeMb = formatFileSizeMb(format.size)
  const sizeText = sizeMb ? ` • ${sizeMb}` : ""

  return (
    <span className="inline-flex items-center">
      <span className="tabular-nums">{format.resP || format.label}</span>
      {format.tag ? (
        <sup className="ml-0.5 text-[10px] font-bold tracking-tight text-primary uppercase">
          {format.tag}
        </sup>
      ) : null}
      {sizeText ? (
        <span className="ml-1 text-xs font-normal text-muted-foreground tabular-nums">
          {sizeText}
        </span>
      ) : null}
    </span>
  )
}

export const VideoQualitySelect = memo(function VideoQualitySelect({
  formats,
  selectedIndex,
  onSelectIndex,
}: VideoQualitySelectProps) {
  const formatItems = useMemo(
    () =>
      formats.map((f, fi) => ({
        value: String(fi),
        label: formatOptionLabel(f),
      })),
    [formats]
  )

  if (formats.length <= 1) return null

  return (
    <Select
      items={formatItems}
      value={String(selectedIndex)}
      onValueChange={(val) => {
        if (val !== undefined && val !== null) {
          onSelectIndex(Number(val))
        }
      }}
    >
      <SelectTrigger aria-label="Video quality" className="h-9">
        <SelectValue>{renderFormatLabel(formats[selectedIndex])}</SelectValue>
      </SelectTrigger>
      <SelectContent align="start">
        {formats.map((f, fi) => (
          <SelectItem
            key={f.url || fi}
            value={String(fi)}
            label={formatOptionLabel(f)}
          >
            {renderFormatLabel(f)}
            <SelectItemIndicator />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
})
