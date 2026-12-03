import { memo, useCallback } from "react"
import { useForm } from "@tanstack/react-form"
import { z } from "zod"
import { Button } from "@ui-sdk/react/button"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@ui-sdk/react/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import {
  DEFAULT_GEMINI_PROMPT,
  SUPPORTED_TARGET_LANGUAGES,
  type TranslationSettings,
} from "@/utils/translationSettings"
import { Languages, XIcon } from "lucide-react"
import { GeminiApiKeyField, GeminiPromptField } from "./GeminiSettingsFields"
import { TranslationEngineSelect } from "./TranslationEngineSelect"

const LANGUAGE_ITEMS = SUPPORTED_TARGET_LANGUAGES.map((lang) => ({
  value: lang.code,
  label: lang.name,
}))

const translationFormSchema = z
  .object({
    engine: z.enum(["google", "gemini"]),
    targetLanguage: z.string(),
    geminiApiKey: z.string(),
    geminiPrompt: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.engine === "gemini") {
      if (!data.geminiApiKey.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["geminiApiKey"],
          message: "Please enter API Key to use Gemini",
        })
      }
      if (!data.geminiPrompt.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["geminiPrompt"],
          message: "Prompt cannot be empty",
        })
      }
    }
  })

export interface TranslationSettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  settings: TranslationSettings
  onSave: (settings: TranslationSettings) => void
}

interface FormInnerProps {
  settings: TranslationSettings
  onClose: () => void
  onSave: (settings: TranslationSettings) => void
}

function getFieldError(meta: {
  isTouched: boolean
  isValid: boolean
  errors: unknown[]
}): { isInvalid: boolean; errorMsg: string | undefined } {
  const isInvalid = meta.isTouched && !meta.isValid
  if (!isInvalid) return { isInvalid: false, errorMsg: undefined }

  for (const err of meta.errors) {
    if (
      err &&
      typeof err === "object" &&
      "message" in err &&
      typeof err.message === "string"
    ) {
      return { isInvalid: true, errorMsg: err.message }
    }
  }
  return { isInvalid: true, errorMsg: undefined }
}

const TranslationFormContent = memo(function TranslationFormContent({
  settings,
  onClose,
  onSave,
}: FormInnerProps) {
  const form = useForm({
    defaultValues: {
      engine: settings.engine,
      targetLanguage: settings.targetLanguage,
      geminiApiKey: settings.geminiApiKey,
      geminiPrompt: settings.geminiPrompt,
    },
    validators: {
      onSubmit: translationFormSchema,
    },
    onSubmit: ({ value }) => {
      onSave({
        engine: value.engine,
        targetLanguage: value.targetLanguage,
        geminiApiKey: value.geminiApiKey.trim(),
        geminiPrompt: value.geminiPrompt.trim() || DEFAULT_GEMINI_PROMPT,
      })
      onClose()
    },
  })

  const handleResetPrompt = useCallback(() => {
    form.setFieldValue("geminiPrompt", DEFAULT_GEMINI_PROMPT)
  }, [form])

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        e.stopPropagation()
        form.handleSubmit()
      }}
      className="flex flex-col gap-4"
    >
      <FieldGroup className="flex flex-col gap-4">
        <form.Field name="engine">
          {(field) => {
            const { isInvalid, errorMsg } = getFieldError(field.state.meta)
            return (
              <Field name={field.name} invalid={isInvalid || undefined}>
                <FieldLabel>Translation Engine</FieldLabel>
                <TranslationEngineSelect
                  value={field.state.value}
                  onValueChange={field.handleChange}
                />
                <FieldDescription>
                  Select translation processing system.
                </FieldDescription>
                {errorMsg ? <FieldError match>{errorMsg}</FieldError> : null}
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="targetLanguage">
          {(field) => {
            const { isInvalid, errorMsg } = getFieldError(field.state.meta)
            return (
              <Field name={field.name} invalid={isInvalid || undefined}>
                <FieldLabel>Target Language</FieldLabel>
                <Select
                  items={LANGUAGE_ITEMS}
                  value={field.state.value}
                  onValueChange={(val) => field.handleChange(val || "")}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPORTED_TARGET_LANGUAGES.map((lang) => (
                      <SelectItem
                        key={lang.code}
                        value={lang.code}
                        label={lang.name}
                      >
                        {lang.name}
                        <SelectItemIndicator />
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldDescription>
                  The language you want to translate into.
                </FieldDescription>
                {errorMsg ? <FieldError match>{errorMsg}</FieldError> : null}
              </Field>
            )
          }}
        </form.Field>

        <form.Subscribe selector={(state) => state.values.engine}>
          {(currentEngine) => {
            if (currentEngine !== "gemini") return null

            return (
              <>
                <form.Field name="geminiApiKey">
                  {(field) => {
                    const { isInvalid, errorMsg } = getFieldError(
                      field.state.meta
                    )
                    return (
                      <GeminiApiKeyField
                        name={field.name}
                        value={field.state.value}
                        invalid={isInvalid}
                        errorMsg={errorMsg}
                        onChange={field.handleChange}
                        onBlur={field.handleBlur}
                      />
                    )
                  }}
                </form.Field>

                <form.Field name="geminiPrompt">
                  {(field) => {
                    const { isInvalid, errorMsg } = getFieldError(
                      field.state.meta
                    )
                    return (
                      <GeminiPromptField
                        name={field.name}
                        value={field.state.value}
                        invalid={isInvalid}
                        errorMsg={errorMsg}
                        onChange={field.handleChange}
                        onBlur={field.handleBlur}
                        onReset={handleResetPrompt}
                      />
                    )
                  }}
                </form.Field>
              </>
            )
          }}
        </form.Subscribe>
      </FieldGroup>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button onClick={onClose} className="h-9 px-3">
          Cancel
        </Button>
        <Button
          type="submit"
          data-variant="solid"
          data-agent-confirm="Saves your translation settings"
          className="h-9 px-3"
        >
          Save settings
        </Button>
      </div>
    </form>
  )
})

export const TranslationSettingsDialog = memo(
  function TranslationSettingsDialog({
    open,
    onOpenChange,
    settings,
    onSave,
  }: TranslationSettingsDialogProps) {
    const handleClose = useCallback(() => {
      onOpenChange(false)
    }, [onOpenChange])

    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogBackdrop />
        <DialogContent className="gap-6 sm:max-w-md">
          <div className="flex flex-col gap-2 pr-8">
            <DialogTitle className="flex items-center gap-2 text-base font-medium">
              <Languages
                className="size-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              Translation Settings
            </DialogTitle>
            <DialogDescription className="m-0 text-sm">
              Customize automatic translation using Google Translate or Gemini
              AI model.
            </DialogDescription>
          </div>

          <DialogClose
            aria-label="Close"
            className="absolute top-4 right-4 size-8 border-transparent bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <XIcon className="size-4" aria-hidden="true" />
          </DialogClose>

          {open ? (
            <TranslationFormContent
              key="open"
              settings={settings}
              onClose={handleClose}
              onSave={onSave}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    )
  }
)
