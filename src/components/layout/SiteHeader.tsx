import { PLATFORM_LIST } from "../../../shared/platforms.ts"
import { ModeToggle } from "./ModeToggle"

const SUPPORTED_PLATFORMS_LABEL = PLATFORM_LIST.map((p) => p.label).join(" · ")

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
        <div className="flex items-center gap-2.5 text-lg font-bold">
          <img
            src="/logo-small.png"
            alt="SNS Downloader"
            width={32}
            height={32}
            className="h-8 w-8 rounded-sm object-cover"
          />
          <span>SNS Downloader</span>
          <span className="hidden rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-flex">
            {SUPPORTED_PLATFORMS_LABEL}
          </span>
        </div>
        <nav className="flex items-center gap-2">
          <ModeToggle />
        </nav>
      </div>
    </header>
  )
}
