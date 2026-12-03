import { memo } from "react"
import { Download, Languages, ShieldCheck } from "lucide-react"

const SUPPORTED_PLATFORMS = [
  {
    name: "X (Twitter)",
    summary:
      "Download HD/FHD videos, GIFs, and high-resolution images from x.com, twitter.com links, or raw Tweet IDs.",
    examples: "x.com/user/status/…",
  },
  {
    name: "Instagram",
    summary:
      "Save public Instagram photos, carousel posts, Reels, and IGTV videos in original quality with no watermark.",
    examples: "instagram.com/reel/… · /p/…",
  },
  {
    name: "Threads",
    summary:
      "Extract and download videos and photos from threads.net and threads.com post links in seconds.",
    examples: "threads.com/@user/post/…",
  },
] as const

const KEY_FEATURES = [
  {
    icon: Download,
    title: "Original Quality & Batch Save",
    description:
      "Pick your preferred MP4 resolution or download all images and videos from a post in one click.",
  },
  {
    icon: Languages,
    title: "Built-in AI Translation",
    description:
      "Translate post text instantly using Google Translate or your own Gemini API key with custom prompts.",
  },
  {
    icon: ShieldCheck,
    title: "Free, Ad-Free & Private",
    description:
      "No sign-up or browser extension needed. Recent search history stays locally in your browser.",
  },
] as const

const FAQ_ITEMS = [
  {
    question: "Which social platforms are supported?",
    answer:
      "SNS Downloader supports public posts from X (formerly Twitter, including x.com, twitter.com, and raw Tweet IDs), Instagram (posts, Reels, and IGTV), and Threads (threads.net and threads.com).",
  },
  {
    question:
      "Are videos and photos downloaded in original quality without watermarks?",
    answer:
      "Yes. SNS Downloader extracts direct media streams from the source post, lets you pick the highest available MP4 resolution, and saves original photos with no added watermarks.",
  },
  {
    question: "Do I need an account or browser extension?",
    answer:
      "No sign-up, extension, or app installation is required. Paste any supported post link and download directly in your browser. Search history stays locally on your device.",
  },
  {
    question: "How does built-in post translation work?",
    answer:
      "After analyzing a post, click Show translation to translate the post text using Google Translate or your own Gemini API key with customizable prompts.",
  },
] as const

export const LandingOverview = memo(function LandingOverview() {
  return (
    <div className="flex flex-col gap-8 pt-2">
      <section
        aria-labelledby="platforms-heading"
        className="flex flex-col gap-3"
      >
        <h2
          id="platforms-heading"
          className="text-sm font-semibold tracking-wide text-muted-foreground uppercase"
        >
          Supported Platforms
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {SUPPORTED_PLATFORMS.map((platform) => (
            <article
              key={platform.name}
              className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-4 text-card-foreground"
            >
              <div className="flex flex-col gap-1">
                <h3 className="text-base font-semibold">{platform.name}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {platform.summary}
                </p>
              </div>
              <p className="font-mono text-xs text-muted-foreground/80">
                {platform.examples}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="features-heading"
        className="flex flex-col gap-3"
      >
        <h2
          id="features-heading"
          className="text-sm font-semibold tracking-wide text-muted-foreground uppercase"
        >
          Why SNS Downloader
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {KEY_FEATURES.map((feature) => {
            const Icon = feature.icon
            return (
              <div
                key={feature.title}
                className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 text-card-foreground"
              >
                <div className="flex items-center gap-2">
                  <Icon
                    className="size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold">{feature.title}</h3>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="flex flex-col gap-3">
        <h2
          id="faq-heading"
          className="text-sm font-semibold tracking-wide text-muted-foreground uppercase"
        >
          Frequently Asked Questions
        </h2>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {FAQ_ITEMS.map((item) => (
            <div
              key={item.question}
              className="flex flex-col gap-1.5 rounded-xl border border-border bg-card p-4 text-card-foreground"
            >
              <dt className="text-sm font-semibold">{item.question}</dt>
              <dd className="text-sm leading-relaxed text-muted-foreground">
                {item.answer}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
})
