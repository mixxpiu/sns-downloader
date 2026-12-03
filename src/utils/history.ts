import type { SocialPlatform, SocialPost } from "../../shared/types.ts"

export interface SearchHistoryItem {
  id: string
  platform?: SocialPlatform
  url: string
  author: string
  authorHandle?: string
  avatar?: string
  thumb?: string
  text: string
  timestamp: number
}

export type HistoryPostInput = Omit<SocialPost, "platform"> & {
  platform?: SocialPlatform
}

const STORAGE_KEY = "x_downloader_search_history_v1"
const MAX_HISTORY_ITEMS = 20

let cachedHistory: SearchHistoryItem[] | null = null

function isValidHistoryItem(item: unknown): item is SearchHistoryItem {
  if (!item || typeof item !== "object") return false
  const candidate = item as Partial<SearchHistoryItem>
  return typeof candidate.id === "string" && typeof candidate.url === "string"
}

export function getStoredHistory(): SearchHistoryItem[] {
  if (cachedHistory) return cachedHistory
  if (typeof window === "undefined") return []

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      cachedHistory = []
      return cachedHistory
    }
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      cachedHistory = []
      return cachedHistory
    }
    cachedHistory = parsed
      .filter(isValidHistoryItem)
      .slice(0, MAX_HISTORY_ITEMS)
    return cachedHistory
  } catch {
    return []
  }
}

export function saveStoredHistory(items: SearchHistoryItem[]): void {
  const bounded = items.slice(0, MAX_HISTORY_ITEMS)
  cachedHistory = bounded
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bounded))
  } catch {
    // Fail silently on quota or privacy mode errors
  }
}

export function extractPostThumbnail(
  post: HistoryPostInput
): string | undefined {
  const videoItem = post.items.find((i) => i.type === "video")
  if (videoItem?.thumb) return videoItem.thumb

  const photoItem = post.items.find((i) => i.type === "image")
  if (photoItem?.thumb || photoItem?.url) {
    return photoItem.thumb || photoItem.url
  }

  return post.avatar
}

export function addPostToHistory(
  post: HistoryPostInput,
  rawUrl: string
): SearchHistoryItem[] {
  const current = getStoredHistory()
  const thumb = extractPostThumbnail(post)
  const platform: SocialPlatform = post.platform || "x"

  const newItem: SearchHistoryItem = {
    id: post.id,
    platform,
    url: rawUrl || post.rawUrl,
    author: post.author || `Post #${post.id}`,
    authorHandle: post.authorHandle,
    avatar: post.avatar,
    thumb,
    text: post.text || "",
    timestamp: Date.now(),
  }

  const filtered = current.filter(
    (item) => !(item.id === post.id && (item.platform || "x") === platform)
  )
  const updated = [newItem, ...filtered].slice(0, MAX_HISTORY_ITEMS)
  saveStoredHistory(updated)
  return updated
}

export function removePostFromHistory(id: string): SearchHistoryItem[] {
  const current = getStoredHistory()
  const updated = current.filter((item) => item.id !== id)
  saveStoredHistory(updated)
  return updated
}

export function clearAllStoredHistory(): void {
  cachedHistory = []
  if (typeof window === "undefined") return
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage removal errors
  }
}
