import { Fragment, memo } from "react"
import { parsePostTextSegments } from "@/utils/postText"

export interface FormattedPostTextProps {
  text: string
}

export const FormattedPostText = memo(function FormattedPostText({
  text,
}: FormattedPostTextProps) {
  if (!text) return null
  const segments = parsePostTextSegments(text)

  return (
    <p className="leading-relaxed [overflow-wrap:anywhere] break-words whitespace-pre-line">
      {segments.map((seg) =>
        seg.kind === "link" ? (
          <Fragment key={seg.key}>
            <a
              href={seg.url}
              target="_blank"
              rel="noopener noreferrer"
              title={seg.url}
              className="inline font-normal text-primary no-underline hover:underline"
            >
              {seg.display}
            </a>
            {seg.trailingPunct}
          </Fragment>
        ) : (
          <Fragment key={seg.key}>{seg.text}</Fragment>
        )
      )}
    </p>
  )
})
