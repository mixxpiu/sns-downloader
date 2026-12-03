import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useState,
  useTransition,
} from "react"
import { useQuery } from "@tanstack/react-query"
import { Button } from "@ui-sdk/react/button"
import { toast } from "@ui-sdk/react/toast"
import { Loader2, Settings } from "lucide-react"
import { translatePostText } from "@/services/translationApi"
import { formatPostDate } from "@/utils/format"
import type { TranslationSettings } from "@/utils/translationSettings"
import type { SocialPost } from "../../../shared/types.ts"
import { FormattedPostText } from "./FormattedPostText"

// Defer loading @tanstack/react-form and zod until settings is opened.
const TranslationSettingsDialog = lazy(() =>
  import("@/components/translation/TranslationSettingsDialog").then((mod) => ({
    default: mod.TranslationSettingsDialog,
  }))
)

export interface PostTranslationBarProps {
  post: SocialPost
  translationSettings: TranslationSettings
  onUpdateTranslationSettings: (settings: TranslationSettings) => void
}

export const PostTranslationBar = memo(function PostTranslationBar({
  post,
  translationSettings,
  onUpdateTranslationSettings,
}: PostTranslationBarProps) {
  const [isShowingTranslation, setIsShowingTranslation] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [hasOpenedSettings, setHasOpenedSettings] = useState(false)
  const [, startTransition] = useTransition()

  const {
    data: translationResult,
    isFetching: isTranslating,
    refetch: executeTranslation,
  } = useQuery({
    queryKey: [
      "translation",
      post.platform,
      post.id,
      translationSettings.engine,
      translationSettings.targetLanguage,
      translationSettings.engine === "gemini"
        ? translationSettings.geminiPrompt
        : "",
    ],
    queryFn: async () => {
      return await translatePostText(post.text, translationSettings)
    },
    enabled: false,
    staleTime: Infinity,
  })

  const openSettings = useCallback(() => {
    setHasOpenedSettings(true)
    setIsSettingsOpen(true)
  }, [])

  const showTranslated = Boolean(
    isShowingTranslation && translationResult?.translatedText
  )

  const handleToggleTranslation = useCallback(async () => {
    if (showTranslated) {
      setIsShowingTranslation(false)
      return
    }

    if (translationResult) {
      setIsShowingTranslation(true)
      return
    }

    if (!post.text) return

    try {
      const res = await executeTranslation()
      if (res.isError && res.error) {
        throw res.error
      }
      if (res.data) {
        startTransition(() => {
          setIsShowingTranslation(true)
        })
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Translation failed"
      toast.error("Translation failed", {
        description: msg,
      })
      if (
        translationSettings.engine === "gemini" &&
        !translationSettings.geminiApiKey
      ) {
        openSettings()
      }
    }
  }, [
    showTranslated,
    translationResult,
    post.text,
    executeTranslation,
    startTransition,
    translationSettings.engine,
    translationSettings.geminiApiKey,
    openSettings,
  ])

  if (!post.text) return null

  const activeText =
    showTranslated && translationResult?.translatedText
      ? translationResult.translatedText
      : post.text

  return (
    <>
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs select-none">
          {showTranslated ? (
            <span className="text-muted-foreground">
              {translationResult?.sourceLangName
                ? `Translated from ${translationResult.sourceLangName}`
                : "Translated"}
            </span>
          ) : null}

          <Button
            onClick={handleToggleTranslation}
            disabled={isTranslating}
            className="h-auto border-transparent bg-transparent px-0 text-xs font-normal text-primary hover:bg-transparent hover:underline"
          >
            {isTranslating ? (
              <>
                <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                Translating...
              </>
            ) : showTranslated ? (
              "Show original"
            ) : (
              "Show translation"
            )}
          </Button>

          <Button
            onClick={openSettings}
            title="Translation settings"
            aria-label="Translation Settings"
            className="ml-0.5 size-6 border-transparent bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Settings className="size-3.5" aria-hidden="true" />
          </Button>
        </div>

        <FormattedPostText text={activeText} />

        {post.created ? (
          <time className="block pt-0.5 text-xs text-muted-foreground">
            {formatPostDate(post.created)}
          </time>
        ) : null}
      </div>

      {hasOpenedSettings ? (
        <Suspense fallback={null}>
          <TranslationSettingsDialog
            open={isSettingsOpen}
            onOpenChange={setIsSettingsOpen}
            settings={translationSettings}
            onSave={onUpdateTranslationSettings}
          />
        </Suspense>
      ) : null}
    </>
  )
})
