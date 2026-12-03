import { memo } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@ui-sdk/react/avatar"
import { Button } from "@ui-sdk/react/button"
import { ExternalLink } from "lucide-react"
import { useProxyFallback } from "@/hooks/useProxyFallback"
import type { TranslationSettings } from "@/utils/translationSettings"
import { getPlatformLabel } from "../../../shared/platforms.ts"
import type { SocialPost } from "../../../shared/types.ts"
import { PostTranslationBar } from "./PostTranslationBar"

export interface PostHeaderCardProps {
  post: SocialPost
  translationSettings: TranslationSettings
  onUpdateTranslationSettings: (settings: TranslationSettings) => void
}

export const PostHeaderCard = memo(function PostHeaderCard({
  post,
  translationSettings,
  onUpdateTranslationSettings,
}: PostHeaderCardProps) {
  const initial = (post.author || "X")[0]?.toUpperCase() ?? "X"
  const { effectiveUrl: effectiveAvatarUrl, handleError: handleAvatarError } =
    useProxyFallback(post.avatar)

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-sm text-card-foreground shadow-xs">
      <header className="flex flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <Avatar className="size-10 shrink-0 rounded-full">
            {effectiveAvatarUrl ? (
              <AvatarImage
                src={effectiveAvatarUrl}
                alt={post.author}
                loading="lazy"
                decoding="async"
                onError={handleAvatarError}
              />
            ) : null}
            <AvatarFallback>{initial}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-base font-medium">
                {post.author || `Post #${post.id}`}
              </span>
              <span className="shrink-0 rounded-md border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground">
                {getPlatformLabel(post.platform)}
              </span>
            </div>
            {post.authorHandle ? (
              <span className="truncate text-sm text-muted-foreground">
                {post.authorHandle}
              </span>
            ) : null}
          </div>
        </div>

        <Button
          className="border-transparent bg-transparent text-primary no-underline hover:bg-transparent hover:underline"
          render={
            <a
              href={post.rawUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open in new tab"
            />
          }
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          Open post
        </Button>
      </header>

      <PostTranslationBar
        post={post}
        translationSettings={translationSettings}
        onUpdateTranslationSettings={onUpdateTranslationSettings}
      />
    </article>
  )
})
