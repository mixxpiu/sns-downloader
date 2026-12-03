import type { ReactNode } from "react"
import { Button } from "@ui-sdk/react/button"
import { OverlayHost } from "@ui-sdk/react/overlays"
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastTitle,
  type ToastType,
} from "@ui-sdk/react/toast"
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"

const TOAST_ICONS: Partial<Record<ToastType, ReactNode>> = {
  success: (
    <CircleCheckIcon
      className="size-4 shrink-0 text-emerald-500"
      aria-hidden="true"
    />
  ),
  info: (
    <InfoIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
  ),
  warning: (
    <TriangleAlertIcon
      className="size-4 shrink-0 text-amber-500"
      aria-hidden="true"
    />
  ),
  error: (
    <OctagonXIcon
      className="size-4 shrink-0 text-destructive"
      aria-hidden="true"
    />
  ),
  loading: (
    <Loader2Icon className="size-4 shrink-0 animate-spin" aria-hidden="true" />
  ),
}

export function ToastOverlay() {
  return (
    <OverlayHost
      toast={{
        side: "bottom",
        align: "end",
        children: (item) => (
          <Toast className="flex-nowrap items-start">
            {TOAST_ICONS[item.type] ?? null}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <ToastTitle className="text-sm font-medium" />
              <ToastDescription className="text-sm" />
            </div>
            {item.action ? (
              <ToastAction render={<Button className="h-7 px-2.5 text-xs" />} />
            ) : null}
            <ToastClose aria-label="Close notification" />
          </Toast>
        ),
      }}
    />
  )
}
