import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createAgent } from "@ui-sdk/react/agent"
import { Button } from "@ui-sdk/react/button"
import { OverlayHost } from "@ui-sdk/react/overlays"
import { describe, expect, test, vi } from "vitest"
import { resolveTargetFromFinalUrl } from "../api/_lib/extractors/meta.ts"
import {
  getPlatformFilePrefix,
  getPlatformLabel,
  parseSocialUrl,
} from "../shared/platforms.ts"
import type { MediaItem, SocialPost } from "../shared/types.ts"
import { createAppAgent, registerWebMCP } from "./agent"
import { App } from "./App"
import { PhotoCard } from "./components/media/PhotoCard"
import { VideoCard } from "./components/media/VideoCard"
import { PostHeaderCard } from "./components/post/PostHeaderCard"
import { PostInputBar } from "./components/search/PostInputBar"
import { TranslationSettingsDialog } from "./components/translation/TranslationSettingsDialog"
import { fetchSocialPost } from "./services/postApi"
import { clearAllStoredHistory, type SearchHistoryItem } from "./utils/history"
import {
  DEFAULT_GEMINI_PROMPT,
  type TranslationSettings,
} from "./utils/translationSettings"

let approve = true
const agent = createAgent({
  allow: (step) => !step.confirm || approve,
})

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
}

const sampleHistory: SearchHistoryItem[] = [
  {
    id: "123456",
    url: "https://x.com/alice/status/123456",
    author: "Alice",
    authorHandle: "@alice",
    text: "Sample post from Alice",
    timestamp: 1700000000000,
  },
]

const sampleVideo: MediaItem = {
  id: "vid-1",
  type: "video",
  url: "https://video.example.com/720.mp4",
  thumb: "https://img.example.com/thumb.jpg",
  formats: [
    {
      label: "1280x720",
      resP: "720p",
      tag: "HD",
      url: "https://video.example.com/720.mp4",
      size: 5 * 1024 * 1024,
    },
    {
      label: "1920x1080",
      resP: "1080p",
      tag: "FHD",
      url: "https://video.example.com/1080.mp4",
      size: 10 * 1024 * 1024,
    },
  ],
}

describe("ui-sdk migration & WebMCP", () => {
  test("agent can inspect and drive the main app controls", async () => {
    const queryClient = createTestQueryClient()
    render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    )

    const components = agent
      .snapshot()
      .filter((entry) => !entry.offPage && entry.component !== "more")

    for (const entry of components) {
      expect(
        entry.label,
        `${entry.component} ${entry.ref} has no name`
      ).toBeTruthy()
    }

    const labels = components.map((entry) => entry.label)
    for (const label of [
      "Social post link",
      "Paste",
      "Analyze",
      "Toggle theme",
    ]) {
      expect(labels, `${label} is missing from snapshot`).toContain(label)
    }

    const result = await agent.act({
      steps: [
        {
          ref: "Social post link",
          action: "setValue",
          args: ["https://x.com/user/status/999"],
        },
      ],
    })
    expect(result.ok, result.error?.message).toBe(true)
    expect(
      screen.getByLabelText<HTMLInputElement>("Social post link").value
    ).toBe("https://x.com/user/status/999")
  })

  test("registerWebMCP registers snapshot, query, and act tools on document.modelContext", async () => {
    const queryClient = createTestQueryClient()
    render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    )

    const tools = new Map<string, { execute: (input: object) => unknown }>()
    Object.assign(document, {
      modelContext: {
        registerTool: async (tool: {
          name: string
          execute: (input: object) => unknown
        }) => {
          tools.set(tool.name, tool)
        },
      },
    })

    const { unregister } = registerWebMCP(agent)
    try {
      expect(Array.from(tools.keys())).toEqual(
        expect.arrayContaining(["snapshot", "query", "act"])
      )

      const snapshotResult = await tools.get("snapshot")!.execute({})
      expect(Array.isArray(snapshotResult)).toBe(true)
      const labels = (snapshotResult as Array<{ label?: string }>).map(
        (entry) => entry.label
      )
      expect(labels).toContain("Social post link")
    } finally {
      unregister()
      delete (document as unknown as Record<string, unknown>).modelContext
    }
  })

  test("agent respects data-agent-confirm and redacts secret API key", async () => {
    const onSave = vi.fn()
    const onOpenChange = vi.fn()
    const initialSettings: TranslationSettings = {
      engine: "google",
      targetLanguage: "vi",
      geminiApiKey: "",
      geminiPrompt: DEFAULT_GEMINI_PROMPT,
    }

    render(
      <TranslationSettingsDialog
        open
        onOpenChange={onOpenChange}
        settings={initialSettings}
        onSave={onSave}
      />
    )

    const openEntries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && entry.component !== "more")
    for (const entry of openEntries) {
      expect(
        entry.label,
        `${entry.component} ${entry.ref} has no name`
      ).toBeTruthy()
    }

    const switchEngine = await agent.act({
      steps: [
        {
          ref: "Translation Engine",
          action: "setValue",
          args: ["Gemini AI"],
        },
        {
          ref: "Target Language",
          action: "setValue",
          args: ["English"],
        },
        {
          ref: "Gemini API Key",
          action: "setValue",
          args: ["AIzaSyTestKey123"],
        },
      ],
    })
    expect(switchEngine.ok, switchEngine.error?.message).toBe(true)

    const apiKeySnapshot = agent
      .snapshot()
      .find((entry) => !entry.offPage && entry.label === "Gemini API Key")
    expect(apiKeySnapshot?.value).toBe("[redacted]")

    approve = false
    const deniedSave = await agent.act({
      steps: [{ ref: "Save settings", action: "press" }],
    })
    expect(deniedSave.ok).toBe(false)
    expect(onSave).not.toHaveBeenCalled()

    approve = true
    const approvedSave = await agent.act({
      steps: [{ ref: "Save settings", action: "press" }],
    })
    expect(approvedSave.ok, approvedSave.error?.message).toBe(true)

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        engine: "gemini",
        targetLanguage: "en",
        geminiApiKey: "AIzaSyTestKey123",
        geminiPrompt: DEFAULT_GEMINI_PROMPT,
      })
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  test("PostInputBar manages search history popover, clear, and submit", async () => {
    const user = userEvent.setup()
    const onAnalyze = vi.fn()
    const onRemoveHistoryItem = vi.fn()
    const onClearAllHistory = vi.fn()

    render(
      <PostInputBar
        isLoading={false}
        history={sampleHistory}
        onAnalyze={onAnalyze}
        onRemoveHistoryItem={onRemoveHistoryItem}
        onClearAllHistory={onClearAllHistory}
      />
    )

    const input = screen.getByLabelText<HTMLInputElement>("Social post link")
    await user.click(input)
    expect(screen.getByText("Search history (1)")).toBeTruthy()

    await user.keyboard("{Escape}")
    await waitFor(() => {
      expect(screen.queryByText("Search history (1)")).toBeNull()
    })

    await user.type(input, "https://x.com/bob/status/42")
    await user.click(screen.getByRole("button", { name: "Analyze" }))
    expect(onAnalyze).toHaveBeenCalledWith("https://x.com/bob/status/42")

    await user.click(screen.getByRole("button", { name: "Clear" }))
    expect(input.value).toBe("")
    expect(document.activeElement).toBe(input)
    expect(screen.getByText("Search history (1)")).toBeTruthy()

    await user.click(
      screen.getByRole("button", { name: "Remove Alice from history" })
    )
    expect(onRemoveHistoryItem).toHaveBeenCalledWith("123456")
  })

  test("VideoCard switches selected quality and passes format index on download", async () => {
    const user = userEvent.setup()
    const onDownload = vi.fn()

    render(
      <VideoCard
        item={sampleVideo}
        index={0}
        isDownloading={false}
        onDownload={onDownload}
      />
    )

    const qualityTrigger = screen.getByRole("combobox", {
      name: "Video quality",
    })
    await user.click(qualityTrigger)
    await user.click(screen.getByRole("option", { name: /1080p/ }))

    await user.click(screen.getByRole("button", { name: "Download" }))
    expect(onDownload).toHaveBeenCalledWith(sampleVideo, 0, 1)
  })

  test("parseSocialUrl detects X, Instagram, and Threads URLs accurately", () => {
    expect(parseSocialUrl("https://x.com/user/status/123456789")).toEqual({
      platform: "x",
      id: "123456789",
      cacheKey: "x:123456789",
      canonicalUrl: "https://x.com/i/status/123456789",
    })

    expect(
      parseSocialUrl("https://www.instagram.com/reels/CdmYaq3LAYo/?igsh=abc")
    ).toEqual({
      platform: "instagram",
      id: "CdmYaq3LAYo",
      cacheKey: "instagram:CdmYaq3LAYo",
      canonicalUrl: "https://www.instagram.com/reel/CdmYaq3LAYo/",
    })

    expect(
      parseSocialUrl("https://instagram.com/someuser/p/DLHQfPiyucu/")
    ).toEqual({
      platform: "instagram",
      id: "DLHQfPiyucu",
      cacheKey: "instagram:DLHQfPiyucu",
      canonicalUrl: "https://www.instagram.com/p/DLHQfPiyucu/",
    })

    expect(
      parseSocialUrl(
        "https://www.threads.net/@instagram/post/DgdYWmOEorg?xmt=1"
      )
    ).toEqual({
      platform: "threads",
      id: "DgdYWmOEorg",
      cacheKey: "threads:DgdYWmOEorg",
      canonicalUrl: "https://www.threads.com/@instagram/post/DgdYWmOEorg",
    })

    expect(parseSocialUrl("https://threads.com/t/DgdENDsGi1o")).toEqual({
      platform: "threads",
      id: "DgdENDsGi1o",
      cacheKey: "threads:DgdENDsGi1o",
      canonicalUrl: "https://www.threads.com/t/DgdENDsGi1o",
    })

    expect(parseSocialUrl("https://www.threads.com/share/HxWvIPEOd")).toEqual({
      platform: "threads",
      id: "HxWvIPEOd",
      cacheKey: "threads:HxWvIPEOd",
      canonicalUrl: "https://www.threads.com/share/HxWvIPEOd",
    })

    expect(
      parseSocialUrl("https://www.threads.net/share/HxWvIPEOd?xmt=1")
    ).toEqual({
      platform: "threads",
      id: "HxWvIPEOd",
      cacheKey: "threads:HxWvIPEOd",
      canonicalUrl: "https://www.threads.com/share/HxWvIPEOd",
    })

    expect(
      resolveTargetFromFinalUrl(
        parseSocialUrl("https://www.threads.com/share/HxWvIPEOd")!,
        "https://www.threads.com/@author/post/ActualCode123"
      )
    ).toEqual({
      platform: "threads",
      id: "ActualCode123",
      cacheKey: "threads:ActualCode123",
      canonicalUrl: "https://www.threads.com/@author/post/ActualCode123",
    })

    expect(
      resolveTargetFromFinalUrl(
        parseSocialUrl("https://www.threads.com/share/HxWvIPEOd")!,
        "https://www.threads.com/login"
      )
    ).toEqual({
      platform: "threads",
      id: "HxWvIPEOd",
      cacheKey: "threads:HxWvIPEOd",
      canonicalUrl: "https://www.threads.com/login",
    })

    expect(parseSocialUrl("https://example.com/not-a-post")).toBeNull()
    expect(parseSocialUrl("https://example.com/alice/status/123456")).toBeNull()

    expect(getPlatformLabel("x")).toBe("X")
    expect(getPlatformFilePrefix("x")).toBe("x")
    expect(getPlatformLabel("instagram")).toBe("Instagram")
    expect(getPlatformFilePrefix("instagram")).toBe("ig")
    expect(getPlatformLabel("threads")).toBe("Threads")
    expect(getPlatformFilePrefix("threads")).toBe("threads")
  })

  test("PhotoCard falls back to /api/proxy on image load error", () => {
    const photoItem: MediaItem = {
      id: "photo-1",
      type: "image",
      url: "https://scontent.cdninstagram.com/v/test.jpg",
      thumb: "https://scontent.cdninstagram.com/v/test.jpg",
    }

    render(
      <PhotoCard
        item={photoItem}
        index={0}
        isDownloading={false}
        onDownload={vi.fn()}
      />
    )

    const img = screen.getByAltText<HTMLImageElement>("Image 1")
    expect(img.getAttribute("src")).toBe(photoItem.url)

    fireEvent.error(img)
    expect(img.getAttribute("src")).toBe(
      `/api/proxy?url=${encodeURIComponent(photoItem.url)}&inline=1`
    )
  })

  test("PhotoCard opens zoomed dialog when image is clicked and closes on Close", async () => {
    const user = userEvent.setup()
    const photoItem: MediaItem = {
      id: "photo_zoom_0",
      type: "image",
      url: "https://pbs.twimg.com/media/zoom-test.jpg",
      thumb: "https://pbs.twimg.com/media/zoom-test.jpg",
    }

    render(
      <PhotoCard
        item={photoItem}
        index={0}
        isDownloading={false}
        onDownload={vi.fn()}
      />
    )

    expect(screen.queryByRole("dialog")).toBeNull()

    await user.click(
      screen.getByRole("button", { name: "View Image 1 full size" })
    )

    const dialog = screen.getByRole("dialog", { name: "Image 1" })
    expect(dialog).toBeTruthy()
    const fullImg = screen.getByAltText<HTMLImageElement>("Image 1 full size")
    expect(fullImg.getAttribute("src")).toBe(photoItem.url)

    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  test("fetchSocialPost falls back to /api/extract when client X fetch fails", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.startsWith("https://api.fxtwitter.com/")) {
        throw new Error("CORS blocked")
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            platform: "x",
            id: "20",
            author: "jack",
            authorHandle: "@jack",
            text: "just setting up my twttr",
            rawUrl: "https://x.com/jack/status/20",
            endpoint: "https://api.vxtwitter.com/i/status/20",
            items: [],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    })
    vi.stubGlobal("fetch", fetchMock)

    try {
      const target = parseSocialUrl("https://x.com/jack/status/20")!
      const result = await fetchSocialPost(target)
      expect(result.platform).toBe("x")
      expect(result.author).toBe("jack")
      expect(result.text).toBe("just setting up my twttr")
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/extract?url=https%3A%2F%2Fx.com%2Fi%2Fstatus%2F20"
      )
    } finally {
      vi.unstubAllGlobals()
    }
  })

  test("PostHeaderCard invalidates translation query when targetLanguage changes and lazy-loads TranslationSettingsDialog", async () => {
    const user = userEvent.setup()
    const samplePost: SocialPost = {
      platform: "x",
      id: "cache-test-1",
      author: "Alice",
      text: "Hello world cache test",
      rawUrl: "https://x.com/alice/status/1",
      items: [],
      endpoint: "https://api.fxtwitter.com/2/status/1",
    }

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      const translated = url.includes("tl=ja")
        ? "こんにちは世界"
        : "Xin chào thế giới"
      return new Response(JSON.stringify([[[translated]], null, "en"]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    })
    vi.stubGlobal("fetch", fetchMock)

    const queryClient = createTestQueryClient()
    const viSettings: TranslationSettings = {
      engine: "google",
      targetLanguage: "vi",
      geminiApiKey: "",
      geminiPrompt: DEFAULT_GEMINI_PROMPT,
    }

    try {
      const { rerender } = render(
        <QueryClientProvider client={queryClient}>
          <PostHeaderCard
            post={samplePost}
            translationSettings={viSettings}
            onUpdateTranslationSettings={vi.fn()}
          />
        </QueryClientProvider>
      )

      expect(screen.queryByRole("dialog")).toBeNull()

      await user.click(screen.getByRole("button", { name: "Show translation" }))
      await waitFor(() => {
        expect(screen.getByText("Xin chào thế giới")).toBeTruthy()
      })

      rerender(
        <QueryClientProvider client={queryClient}>
          <PostHeaderCard
            post={samplePost}
            translationSettings={{ ...viSettings, targetLanguage: "ja" }}
            onUpdateTranslationSettings={vi.fn()}
          />
        </QueryClientProvider>
      )

      await user.click(screen.getByRole("button", { name: "Show translation" }))
      await waitFor(() => {
        expect(screen.getByText("こんにちは世界")).toBeTruthy()
      })

      await user.click(
        screen.getByRole("button", { name: "Translation Settings" })
      )
      await waitFor(() => {
        expect(
          screen.getByRole("dialog", { name: "Translation Settings" })
        ).toBeTruthy()
      })
    } finally {
      vi.unstubAllGlobals()
    }
  })

  test("VideoCard inside PostResults resets selectedFormatIndex when switching posts sharing video_0 id", async () => {
    const user = userEvent.setup()
    const makePost = (
      id: string,
      author: string,
      text: string
    ): SocialPost => ({
      platform: "x",
      id,
      author,
      authorHandle: `@${author.toLowerCase()}`,
      text,
      rawUrl: `https://x.com/${author.toLowerCase()}/status/${id}`,
      endpoint: `/api/extract?url=https%3A%2F%2Fx.com%2Fi%2Fstatus%2F${id}`,
      items: [
        {
          id: "video_0",
          type: "video",
          url: "https://video.example.com/1080.mp4",
          thumb: "https://img.example.com/thumb.jpg",
          formats: [
            {
              label: "1920x1080",
              width: 1920,
              height: 1080,
              resP: "1080p",
              tag: "FHD",
              url: "https://video.example.com/1080.mp4",
              size: 10 * 1024 * 1024,
            },
            {
              label: "1280x720",
              width: 1280,
              height: 720,
              resP: "720p",
              tag: "HD",
              url: "https://video.example.com/720.mp4",
              size: 5 * 1024 * 1024,
            },
          ],
        },
      ],
    })

    const post1 = makePost("101", "Alice", "First video post")
    const post2 = makePost("202", "Bob", "Second video post")

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.startsWith("https://api.fxtwitter.com/")) {
        throw new Error("Force extract fallback")
      }
      const data = url.includes("202") ? post2 : post1
      return new Response(JSON.stringify({ success: true, data }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    })
    vi.stubGlobal("fetch", fetchMock)

    const queryClient = createTestQueryClient()

    try {
      render(
        <QueryClientProvider client={queryClient}>
          <App />
        </QueryClientProvider>
      )

      const input = screen.getByLabelText<HTMLInputElement>("Social post link")
      const analyzeBtn = screen.getByRole("button", { name: "Analyze" })

      await user.type(input, "https://x.com/alice/status/101")
      await user.click(analyzeBtn)

      await waitFor(() => {
        expect(screen.getByText("First video post")).toBeTruthy()
      })

      const trigger1 = screen.getByRole("combobox", { name: "Video quality" })
      expect(trigger1.textContent).toContain("1080p")
      await user.click(trigger1)
      await user.click(screen.getByRole("option", { name: /720p/ }))
      expect(trigger1.textContent).toContain("720p")

      await user.clear(input)
      await user.type(input, "https://x.com/bob/status/202")
      await user.click(analyzeBtn)

      await waitFor(() => {
        expect(screen.getByText("Second video post")).toBeTruthy()
      })

      const trigger2 = screen.getByRole("combobox", { name: "Video quality" })
      expect(trigger2.textContent).toContain("1080p")
      expect(trigger2.textContent).not.toContain("720p")
    } finally {
      clearAllStoredHistory()
      vi.unstubAllGlobals()
    }
  })

  test("createAppAgent allows unconfirmed actions and prompts via alert-dialog when confirm is set", async () => {
    const user = userEvent.setup()
    const onSafe = vi.fn()
    const onRisky = vi.fn()

    render(
      <>
        <Button onClick={onSafe}>Safe action</Button>
        <Button data-agent-confirm="Confirms risky action" onClick={onRisky}>
          Risky action
        </Button>
        <OverlayHost />
      </>
    )

    const appAgent = createAppAgent()

    const safeResult = await appAgent.act({
      steps: [{ ref: "Safe action", action: "press" }],
    })
    expect(safeResult.ok, safeResult.error?.message).toBe(true)
    expect(onSafe).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("alertdialog")).toBeNull()

    const deniedPromise = appAgent.act({
      steps: [{ ref: "Risky action", action: "press" }],
    })
    const denyDialog = await screen.findByRole("alertdialog")
    expect(denyDialog.textContent).toContain("Confirms risky action")
    await user.click(screen.getByRole("button", { name: "Deny" }))

    const deniedResult = await deniedPromise
    expect(deniedResult.ok).toBe(false)
    expect(onRisky).not.toHaveBeenCalled()

    const allowedPromise = appAgent.act({
      steps: [{ ref: "Risky action", action: "press" }],
    })
    await screen.findByRole("alertdialog")
    await user.click(screen.getByRole("button", { name: "Allow" }))

    const allowedResult = await allowedPromise
    expect(allowedResult.ok, allowedResult.error?.message).toBe(true)
    expect(onRisky).toHaveBeenCalledTimes(1)
  })
})
