import { createAgent, registerTools } from "@ui-sdk/react/agent"

export function createAppAgent() {
  return createAgent({
    allow: async (step) => {
      if (!step.confirm) return true
      const { confirm } = await import("@ui-sdk/react/alert-dialog")
      return confirm({
        title: "Allow agent action?",
        description: step.confirm,
        confirmLabel: "Allow",
        cancelLabel: "Deny",
      })
    },
  })
}

export function registerWebMCP(appAgent = createAppAgent()) {
  if (typeof window !== "undefined") {
    Object.assign(window, { agent: appAgent })
  }
  const unregister = registerTools(appAgent, {
    allow: () => true,
  })
  return { agent: appAgent, unregister }
}
