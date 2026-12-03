import type { ReactNode } from "react"
import {
  createColorScheme,
  createLocalStorage,
  type ColorSchemeValue,
} from "@ui-sdk/core"
import { Preferences, usePreference } from "@ui-sdk/react/preferences"

const colorScheme = createColorScheme({
  global: true,
  storage: createLocalStorage("vite-ui-theme"),
})

export function ThemeProvider({ children }: { children: ReactNode }) {
  return <Preferences preferences={[colorScheme]}>{children}</Preferences>
}

export function useTheme() {
  const state = usePreference(colorScheme)
  return {
    theme: state.value,
    resolvedTheme: state.resolved,
    setTheme: (next: ColorSchemeValue) => colorScheme.set(next),
  }
}
