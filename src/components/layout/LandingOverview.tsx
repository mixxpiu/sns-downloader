import { memo } from "react"
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react/accordion"
import { ChevronDown, Download, Languages, ShieldCheck } from "lucide-react"

const SUPPORTED_PLATFORMS = [
  {
    name: "X (Twitter)",
    summary:
      "Download HD/FHD videos, GIFs, and high-resolution images from x.com, twitter.com links, or raw Tweet IDs.",
  },
  {
    name: "Instagram",
    summary:
      "Save public Instagram photos, carousel posts, Reels, and IGTV videos in original quality with no watermark.",
  },
  {
    name: "Threads",
    summary:
      "Extract and download videos and photos from threads.net and threads.com post links in seconds.",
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
    value: "platforms",
    question: "Which social platforms are supported?",
    answer:
      "SNS Downloader supports public posts from X (formerly Twitter, including x.com, twitter.com, and raw Tweet IDs), Instagram (posts, Reels, and IGTV), and Threads (threads.net and threads.com).",
  },
  {
    value: "quality",
    question:
      "Are videos and photos downloaded in original quality without watermarks?",
    answer:
      "Yes. SNS Downloader extracts direct media streams from the source post, lets you pick the highest available MP4 resolution, and saves original photos with no added watermarks.",
  },
  {
    value: "account",
    question: "Do I need an account or browser extension?",
    answer:
      "No sign-up, extension, or app installation is required. Paste any supported post link and download directly in your browser. Search history stays locally on your device.",
  },
  {
    value: "translation",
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
              className="flex flex-col gap-1 rounded-xl border border-border bg-card p-4 text-card-foreground"
            >
              <h3 className="text-base font-semibold">{platform.name}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {platform.summary}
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
        <Accordion
          aria-label="Frequently Asked Questions"
          aria-labelledby="faq-heading"
          defaultValue={["platforms"]}
          className="flex w-full max-w-none flex-col divide-y divide-border rounded-xl border border-border bg-card text-card-foreground"
        >
          {FAQ_ITEMS.map((item) => (
            <AccordionItem key={item.value} value={item.value}>
              <AccordionHeader>
                <AccordionTrigger className="group flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-sm font-semibold transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring">
                  <span>{item.question}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-open:rotate-180"
                  />
                </AccordionTrigger>
              </AccordionHeader>
              <AccordionPanel className="px-4 pb-4 text-sm leading-relaxed text-muted-foreground">
                {item.answer}
              </AccordionPanel>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </div>
  )
})
