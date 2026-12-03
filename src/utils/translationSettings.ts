export type TranslationEngine = "google" | "gemini"

export interface TranslationSettings {
  engine: TranslationEngine
  targetLanguage: string
  geminiApiKey: string
  geminiPrompt: string
}

const STORAGE_KEY = "x_downloader_translation_settings_v1"

export const DEFAULT_GEMINI_PROMPT =
  "You are a professional translator. Translate this social media post to the target language naturally, with accurate Kpop/social media context, keeping emojis, hashtags and links intact (if any). Return only the translated content, no explanations or markdown code blocks."

export const DEFAULT_TRANSLATION_SETTINGS: TranslationSettings = {
  engine: "google",
  targetLanguage: "vi",
  geminiApiKey: "",
  geminiPrompt: DEFAULT_GEMINI_PROMPT,
}

export const SUPPORTED_TARGET_LANGUAGES = [
  { code: "vi", name: "Vietnamese" },
  { code: "en", name: "English" },
  { code: "ko", name: "Korean" },
  { code: "ja", name: "Japanese" },
  { code: "zh-CN", name: "Chinese (Simplified)" },
  { code: "es", name: "Spanish" },
  { code: "fr", name: "French" },
  { code: "th", name: "Thai" },
]

let cachedSettings: TranslationSettings | null = null

export function getStoredTranslationSettings(): TranslationSettings {
  if (cachedSettings) return cachedSettings
  if (typeof window === "undefined") return DEFAULT_TRANSLATION_SETTINGS

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      cachedSettings = DEFAULT_TRANSLATION_SETTINGS
      return cachedSettings
    }
    const parsed = JSON.parse(raw) as Partial<TranslationSettings> | null
    cachedSettings = {
      engine: parsed?.engine === "gemini" ? "gemini" : "google",
      targetLanguage:
        typeof parsed?.targetLanguage === "string" && parsed.targetLanguage
          ? parsed.targetLanguage
          : "vi",
      geminiApiKey:
        typeof parsed?.geminiApiKey === "string"
          ? parsed.geminiApiKey.trim()
          : "",
      geminiPrompt:
        typeof parsed?.geminiPrompt === "string" &&
        parsed.geminiPrompt.trim().length > 0
          ? parsed.geminiPrompt
          : DEFAULT_GEMINI_PROMPT,
    }
    return cachedSettings
  } catch {
    return DEFAULT_TRANSLATION_SETTINGS
  }
}

export function saveStoredTranslationSettings(
  settings: TranslationSettings
): void {
  cachedSettings = { ...settings }
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Ignore localStorage quota or privacy mode errors
  }
}
