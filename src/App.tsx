import { useCallback, useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { toast } from "@ui-sdk/react/toast"
import { LandingOverview } from "@/components/layout/LandingOverview"
import { SiteFooter } from "@/components/layout/SiteFooter"
import { SiteHeader } from "@/components/layout/SiteHeader"
import { ThemeProvider } from "@/components/layout/ThemeProvider"
import { ToastOverlay } from "@/components/layout/ToastOverlay"
import { PostResults } from "@/components/post/PostResults"
import { PostInputBar } from "@/components/search/PostInputBar"
import { fetchSocialPost } from "@/services/postApi"
import {
  addPostToHistory,
  clearAllStoredHistory,
  getStoredHistory,
  removePostFromHistory,
  type SearchHistoryItem,
} from "@/utils/history"
import {
  getStoredTranslationSettings,
  saveStoredTranslationSettings,
  type TranslationSettings,
} from "@/utils/translationSettings"
import { parseSocialUrl } from "../shared/platforms.ts"
import type { ParsedSocialTarget } from "../shared/types.ts"

export function App() {
  const [history, setHistory] = useState<SearchHistoryItem[]>(() =>
    getStoredHistory()
  )
  const [activeInput, setActiveInput] = useState<
    (ParsedSocialTarget & { url: string }) | null
  >(null)
  const [translationSettings, setTranslationSettings] =
    useState<TranslationSettings>(() => getStoredTranslationSettings())

  const {
    data: post,
    isFetching: isLoading,
    error,
    isStale,
    refetch,
  } = useQuery({
    queryKey: ["post", activeInput?.cacheKey],
    queryFn: async () => {
      if (!activeInput) return null
      const data = await fetchSocialPost(activeInput)
      const updatedHistory = addPostToHistory(data, activeInput.url)
      setHistory(updatedHistory)
      if (data.items.length === 0) {
        toast.warning("Post does not contain images or videos")
      }
      return data
    },
    enabled: !!activeInput?.cacheKey,
    staleTime: 5 * 60 * 1000,
  })

  useEffect(() => {
    if (error) {
      const message =
        error instanceof Error ? error.message : "Error fetching post data"
      toast.error(message)
    }
  }, [error])

  const handleUpdateTranslationSettings = useCallback(
    (newSettings: TranslationSettings) => {
      setTranslationSettings(newSettings)
      saveStoredTranslationSettings(newSettings)
    },
    []
  )

  const handleAnalyze = useCallback(
    (rawUrl: string) => {
      const trimmed = rawUrl.trim()
      if (!trimmed) {
        toast.error("Please enter an X, Instagram, or Threads link")
        return
      }

      const target = parseSocialUrl(trimmed)
      if (!target) {
        toast.error("No valid X, Instagram, or Threads post found in link")
        return
      }

      if (activeInput?.cacheKey === target.cacheKey) {
        if (error || isStale) {
          void refetch()
        }
        return
      }

      setActiveInput({ ...target, url: trimmed })
    },
    [activeInput, error, isStale, refetch]
  )

  const handleRemoveHistoryItem = useCallback((id: string) => {
    setHistory(removePostFromHistory(id))
  }, [])

  const handleClearAllHistory = useCallback(() => {
    clearAllStoredHistory()
    setHistory([])
  }, [])

  return (
    <ThemeProvider>
      <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8">
          <ToastOverlay />

          <section className="sr-only">
            <h1>Download X, Instagram &amp; Threads Media</h1>
            <p>
              Save original-quality videos and photos without watermarks, plus
              built-in AI translation.
            </p>
          </section>

          <PostInputBar
            isLoading={isLoading}
            history={history}
            onAnalyze={handleAnalyze}
            onRemoveHistoryItem={handleRemoveHistoryItem}
            onClearAllHistory={handleClearAllHistory}
          />

          {post ? (
            <PostResults
              key={`${post.platform}:${post.id}`}
              post={post}
              translationSettings={translationSettings}
              onUpdateTranslationSettings={handleUpdateTranslationSettings}
            />
          ) : (
            <LandingOverview />
          )}
        </main>
        <SiteFooter />
      </div>
    </ThemeProvider>
  )
}
