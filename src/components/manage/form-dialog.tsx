'use client'

import { LoaderCircle } from 'lucide-react'
import {
  createContext,
  useContext,
  useId,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import type { ActionResult } from '@/server/action-result'

type ActionError = Extract<ActionResult<never>, { ok: false }>['error']

interface FormContextValue {
  /** Unique DOM id for a field name inside this form. */
  idFor: (name: string) => string
  errorFor: (name: string) => string | undefined
  pending: boolean
  /** Local draft keys to clear once the form saves (see DraftTextarea). */
  registerDraft: (storageKey: string) => void
}

const FormContext = createContext<FormContextValue | null>(null)

/** Field helpers read ids and errors from the surrounding form. */
export function useFormFields(): FormContextValue {
  const ctx = useContext(FormContext)
  if (!ctx) throw new Error('Form fields must be inside <FormDialog> or <ActionForm>')
  return ctx
}

interface ActionFormProps<T> {
  action: (formData: FormData) => Promise<ActionResult<T>>
  /** Toast after success. */
  successMessage?: string
  onSuccess?: (data: T) => void
  children: ReactNode
  /** Footer (submit button etc.); receives the pending state. */
  footer: (pending: boolean) => ReactNode
  className?: string
}

/**
 * Form that calls a Server Action with its FormData and shows field errors inline.
 * It submits through `onSubmit` (not the `action` prop) so React does not reset the
 * fields after a failed save: people never lose what they typed.
 */
export function ActionForm<T>({
  action,
  successMessage,
  onSuccess,
  children,
  footer,
  className,
}: ActionFormProps<T>) {
  const baseId = useId()
  const [error, setError] = useState<ActionError | null>(null)
  const [pending, startTransition] = useTransition()
  const drafts = useRef(new Set<string>())

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    const formData = new FormData(event.currentTarget)
    startTransition(async () => {
      const result = await action(formData)
      if (result.ok) {
        setError(null)
        for (const key of drafts.current) window.localStorage.removeItem(key)
        if (successMessage) toast.success(successMessage)
        onSuccess?.(result.data)
      } else {
        setError(result.error)
      }
    })
  }

  const value: FormContextValue = {
    idFor: (name) => `${baseId}-${name}`,
    errorFor: (name) => error?.fieldErrors?.[name]?.[0],
    pending,
    registerDraft: (key) => {
      drafts.current.add(key)
    },
  }
  return (
    <FormContext.Provider value={value}>
      <form onSubmit={onSubmit} noValidate className={cn('grid gap-4', className)}>
        {children}
        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
          >
            {error.message}
          </p>
        ) : null}
        {footer(pending)}
      </form>
    </FormContext.Provider>
  )
}

/** Primary submit button with a spinner while saving. */
export function SubmitButton({
  pending,
  children,
  className,
}: {
  pending: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <Button
      type="submit"
      disabled={pending}
      className={cn('press h-11 min-w-28 bg-teal px-5 text-white hover:bg-teal/90', className)}
    >
      {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
      {children}
    </Button>
  )
}

interface FormDialogProps<T> extends Omit<ActionFormProps<T>, 'footer' | 'className'> {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: ReactNode
  submitLabel: string
  /** Left side of the footer, e.g. a Delete button in edit dialogs. */
  footerStart?: ReactNode
  /** Wider dialog for long forms. */
  wide?: boolean
  /** Keeps the submit spinner going after saving, e.g. while the next page opens. */
  busy?: boolean
  /** Extra content below the form (e.g. creatives of a saved post). */
  after?: ReactNode
}

/** Create/edit dialog: title, fields, inline errors, Cancel + primary Save. Closes on success unless `onSuccess` is given. */
export function FormDialog<T>({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  footerStart,
  wide,
  busy,
  after,
  onSuccess,
  ...form
}: FormDialogProps<T>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          'max-h-[92svh] overflow-y-auto rounded-2xl border-line p-5 sm:p-6',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-lg',
        )}
      >
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-2xl text-teal">{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <ActionForm
          {...form}
          onSuccess={(data) => (onSuccess ? onSuccess(data) : onOpenChange(false))}
          footer={(pending) => (
            <DialogFooter className="mt-2 flex-row flex-wrap items-center gap-2 sm:justify-between">
              <div className="mr-auto">{footerStart}</div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <SubmitButton pending={pending || Boolean(busy)}>{submitLabel}</SubmitButton>
              </div>
            </DialogFooter>
          )}
        />
        {after}
      </DialogContent>
    </Dialog>
  )
}
