import {
  DEFAULT_GEMINI_PROMPT,
  SUPPORTED_TARGET_LANGUAGES,
  type TranslationSettings,
} from "@/utils/translationSettings"

export interface TranslationResult {
  translatedText: string
  sourceLangName?: string
}

interface GeminiErrorResponse {
  error?: { message?: string }
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>
    }
  }>
}

const MAX_TRANSLATION_CACHE_SIZE = 100
const translationMemoryCache = new Map<string, TranslationResult>()

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  ko: "Korean",
  ja: "Japanese",
  zh: "Chinese",
  es: "Spanish",
  fr: "French",
  de: "German",
  th: "Thai",
  vi: "Vietnamese",
}

function setCachedTranslation(key: string, value: TranslationResult): void {
  if (translationMemoryCache.has(key)) {
    translationMemoryCache.delete(key)
  } else if (translationMemoryCache.size >= MAX_TRANSLATION_CACHE_SIZE) {
    const oldestKey = translationMemoryCache.keys().next().value
    if (oldestKey !== undefined) {
      translationMemoryCache.delete(oldestKey)
    }
  }
  translationMemoryCache.set(key, value)
}

async function translateWithGoogle(
  text: string,
  targetLanguage: string
): Promise<TranslationResult> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLanguage}&dt=t&q=${encodeURIComponent(
    text
  )}`

  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`Google Translate returned HTTP error ${res.status}`)
  }

  const data: unknown = await res.json()
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error("Invalid Google Translate response format")
  }

  const translatedText = data[0]
    .map((seg) => (Array.isArray(seg) && seg[0] ? String(seg[0]) : ""))
    .join("")

  const rawLangCode = typeof data[2] === "string" ? data[2].toLowerCase() : ""
  const sourceLangName =
    LANGUAGE_NAMES[rawLangCode] ||
    (rawLangCode ? rawLangCode.toUpperCase() : "foreign language")

  return {
    translatedText,
    sourceLangName,
  }
}

async function translateWithGemini(
  text: string,
  targetLanguage: string,
  apiKey: string,
  prompt: string
): Promise<TranslationResult> {
  const cleanKey = apiKey.trim()
  if (!cleanKey) {
    throw new Error(
      "Please enter Gemini API Key in Translation Settings to use"
    )
  }

  const effectivePrompt = prompt.trim() || DEFAULT_GEMINI_PROMPT
  const targetLangName =
    SUPPORTED_TARGET_LANGUAGES.find((l) => l.code === targetLanguage)?.name ||
    targetLanguage

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    cleanKey
  )}`

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `${effectivePrompt}\n\nTarget Language: ${targetLangName}\n\nText to translate:\n${text}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.3,
      },
    }),
  })

  if (!res.ok) {
    const errorJson = (await res
      .json()
      .catch(() => null)) as GeminiErrorResponse | null
    const errorMsg =
      errorJson?.error?.message ||
      `Gemini API Error (status code ${res.status})`
    throw new Error(errorMsg)
  }

  const data = (await res.json()) as GeminiGenerateResponse
  const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text

  if (typeof candidateText !== "string" || !candidateText.trim()) {
    throw new Error("Gemini did not return valid translation content")
  }

  return {
    translatedText: candidateText.trim(),
    sourceLangName: "AI Gemini",
  }
}

export async function translatePostText(
  text: string,
  settings: TranslationSettings
): Promise<TranslationResult> {
  const trimmed = text.trim()
  if (!trimmed) {
    return { translatedText: "" }
  }

  const cacheKey = `${settings.engine}:${settings.targetLanguage}:${settings.engine === "gemini" ? settings.geminiPrompt : ""}:${trimmed}`
  const cached = translationMemoryCache.get(cacheKey)
  if (cached) {
    setCachedTranslation(cacheKey, cached)
    return cached
  }

  const result =
    settings.engine === "gemini"
      ? await translateWithGemini(
          trimmed,
          settings.targetLanguage,
          settings.geminiApiKey,
          settings.geminiPrompt
        )
      : await translateWithGoogle(trimmed, settings.targetLanguage)

  setCachedTranslation(cacheKey, result)
  return result
}
