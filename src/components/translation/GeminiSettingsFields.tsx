import { memo } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ui-sdk/react/field"
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input"
import { Textarea } from "@ui-sdk/react/textarea"
import { ExternalLink } from "lucide-react"

export interface GeminiApiKeyFieldProps {
  name: string
  value: string
  invalid?: boolean
  errorMsg?: string
  onChange: (value: string) => void
  onBlur: () => void
}

export const GeminiApiKeyField = memo(function GeminiApiKeyField({
  name,
  value,
  invalid,
  errorMsg,
  onChange,
  onBlur,
}: GeminiApiKeyFieldProps) {
  return (
    <Field name={name} invalid={invalid || undefined} data-agent-secret="">
      <div className="flex items-center justify-between">
        <FieldLabel>Gemini API Key</FieldLabel>
        <a
          href="https://aistudio.google.com/app/apikey"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-normal text-primary no-underline hover:underline"
        >
          Get Gemini API Key
          <ExternalLink className="size-3" aria-hidden="true" />
        </a>
      </div>
      <PasswordInput
        value={value}
        onValueChange={onChange}
        autoComplete="off"
        className="h-9"
      >
        <PasswordInputControl
          placeholder="AIzaSy..."
          onBlur={onBlur}
          className="font-mono text-xs"
        />
        <PasswordInputToggle aria-label="Show Gemini API Key" />
      </PasswordInput>
      <FieldDescription>
        Stored safely on device, not sent to server.
      </FieldDescription>
      {errorMsg ? <FieldError match>{errorMsg}</FieldError> : null}
    </Field>
  )
})

export interface GeminiPromptFieldProps {
  name: string
  value: string
  invalid?: boolean
  errorMsg?: string
  onChange: (value: string) => void
  onBlur: () => void
  onReset: () => void
}

export const GeminiPromptField = memo(function GeminiPromptField({
  name,
  value,
  invalid,
  errorMsg,
  onChange,
  onBlur,
  onReset,
}: GeminiPromptFieldProps) {
  return (
    <Field name={name} invalid={invalid || undefined} data-agent-secret="">
      <div className="flex items-center justify-between">
        <FieldLabel>Translation prompt</FieldLabel>
        <Button
          onClick={onReset}
          className="h-auto border-transparent bg-transparent px-0 text-[11px] font-normal text-muted-foreground underline hover:bg-transparent hover:text-foreground"
        >
          Restore default
        </Button>
      </div>
      <Textarea
        rows={3}
        placeholder="Enter translation prompt..."
        value={value}
        onBlur={onBlur}
        onValueChange={onChange}
        className="resize-none text-xs"
      />
      <FieldDescription>Set translation tone and context.</FieldDescription>
      {errorMsg ? <FieldError match>{errorMsg}</FieldError> : null}
    </Field>
  )
})
