'use client'

import { ChevronDown, Eye, EyeOff } from 'lucide-react'
import { useCallback, useState, type ComponentProps, type ReactNode } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useDebouncedCallback } from '@/hooks/use-debounced-callback'
import { TIMING } from '@/lib/constants/timing'
import { cn } from '@/lib/utils'

import { useFormFields } from './form-dialog'

interface ShellProps {
  label: ReactNode
  name: string
  hint?: ReactNode
  className?: string
  children: (props: { id: string; invalid: boolean; describedBy: string | undefined }) => ReactNode
}

/** Label + control + hint + inline error, wired with ids for screen readers. */
function FieldShell({ label, name, hint, className, children }: ShellProps) {
  const { idFor, errorFor } = useFormFields()
  const id = idFor(name)
  const error = errorFor(name)
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className={cn('grid gap-1.5', className)}>
      <Label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </Label>
      {children({ id, invalid: Boolean(error), describedBy })}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

const controlClass = 'h-11 bg-white text-base md:text-sm'

type TextFieldProps = {
  label: ReactNode
  name: string
  hint?: ReactNode
  className?: string
} & Omit<ComponentProps<'input'>, 'name' | 'id'>

export function TextField({ label, name, hint, className, ...input }: TextFieldProps) {
  return (
    <FieldShell label={label} name={name} hint={hint} className={className}>
      {({ id, invalid, describedBy }) => (
        <Input
          id={id}
          name={name}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={controlClass}
          {...input}
        />
      )}
    </FieldShell>
  )
}

type PasswordFieldProps = {
  label: ReactNode
  name: string
  hint?: ReactNode
  className?: string
} & Omit<ComponentProps<'input'>, 'name' | 'id' | 'type'>

/** Password input with a show/hide button (same look as the login form). */
export function PasswordField({ label, name, hint, className, ...input }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  return (
    <FieldShell label={label} name={name} hint={hint} className={className}>
      {({ id, invalid, describedBy }) => (
        <div className="relative">
          <Input
            id={id}
            name={name}
            type={visible ? 'text' : 'password'}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={cn(controlClass, 'pr-12')}
            {...input}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground hover:text-ink"
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            aria-controls={id}
          >
            {visible ? (
              <EyeOff className="size-5" aria-hidden />
            ) : (
              <Eye className="size-5" aria-hidden />
            )}
          </button>
        </div>
      )}
    </FieldShell>
  )
}

type TextAreaFieldProps = {
  label: ReactNode
  name: string
  hint?: ReactNode
  className?: string
  /** When set, typing is saved locally (debounced) and restored if the dialog is closed by mistake. */
  draftKey?: string
} & Omit<ComponentProps<'textarea'>, 'name' | 'id'>

export function TextAreaField({
  label,
  name,
  hint,
  className,
  draftKey,
  ...textarea
}: TextAreaFieldProps) {
  return (
    <FieldShell label={label} name={name} hint={hint} className={className}>
      {({ id, invalid, describedBy }) =>
        draftKey ? (
          <DraftTextarea
            id={id}
            name={name}
            draftKey={draftKey}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            {...textarea}
          />
        ) : (
          <Textarea
            id={id}
            name={name}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className="min-h-16 bg-white"
            {...textarea}
          />
        )
      }
    </FieldShell>
  )
}

/**
 * Textarea that never loses typing (steering 01, rule 5): saves to localStorage 800ms after
 * the last keystroke and restores on open. Drafts are cleared when the form saves.
 */
function DraftTextarea({
  draftKey,
  onChange,
  ...props
}: ComponentProps<'textarea'> & { draftKey: string }) {
  const { registerDraft } = useFormFields()
  const storageKey = `smm:draft:${draftKey}`

  const save = useDebouncedCallback((value: string) => {
    try {
      window.localStorage.setItem(storageKey, value)
    } catch {
      // Storage full or blocked: the field still works, it just is not backed up.
    }
  }, TIMING.draftDebounceMs)

  // Ref callback (not an effect): restore once, when the element mounts.
  const restore = useCallback(
    (el: HTMLTextAreaElement | null) => {
      // Runs again when the callback identity changes; restore only once per element.
      if (!el || el.dataset.draftRestored) return
      el.dataset.draftRestored = '1'
      registerDraft(storageKey)
      const draft = window.localStorage.getItem(storageKey)
      if (draft !== null && draft !== el.value) el.value = draft
    },
    [registerDraft, storageKey],
  )

  return (
    <Textarea
      ref={restore}
      className="min-h-16 bg-white"
      onChange={(e) => {
        save(e.target.value)
        onChange?.(e)
      }}
      {...props}
    />
  )
}

export interface Option {
  value: string
  label: string
}

type SelectFieldProps = {
  label: ReactNode
  name: string
  hint?: ReactNode
  className?: string
  options: ReadonlyArray<Option>
  /** Adds a first empty option with this label. */
  placeholder?: string
} & Omit<ComponentProps<'select'>, 'name' | 'id'>

/** Native select (best on phones), styled like the other inputs. */
export function SelectField({
  label,
  name,
  hint,
  className,
  options,
  placeholder,
  ...select
}: SelectFieldProps) {
  return (
    <FieldShell label={label} name={name} hint={hint} className={className}>
      {({ id, invalid, describedBy }) => (
        <div className="relative">
          <select
            id={id}
            name={name}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={cn(
              'h-11 w-full appearance-none rounded-md border border-input bg-white pr-10 pl-3 text-base shadow-xs outline-none md:text-sm',
              'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive',
            )}
            {...select}
          >
            {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
        </div>
      )}
    </FieldShell>
  )
}

/** Group of checkboxes submitted as repeated `name` values (e.g. platforms). */
export function CheckboxGroupField(props: {
  label: ReactNode
  name: string
  options: ReadonlyArray<Option>
  defaultValues: ReadonlyArray<string>
  hint?: ReactNode
}) {
  const { idFor, errorFor } = useFormFields()
  const error = errorFor(props.name)
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1.5 text-sm font-medium text-ink">{props.label}</legend>
      <div className="flex flex-wrap gap-2">
        {props.options.map((o) => {
          const id = idFor(`${props.name}-${o.value}`)
          return (
            <label
              key={o.value}
              htmlFor={id}
              className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-white px-3.5 text-sm has-data-[state=checked]:border-mint has-data-[state=checked]:bg-mint/5"
            >
              <Checkbox
                id={id}
                name={props.name}
                value={o.value}
                defaultChecked={props.defaultValues.includes(o.value)}
              />
              {o.label}
            </label>
          )
        })}
      </div>
      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : props.hint ? (
        <p className="text-xs text-muted-foreground">{props.hint}</p>
      ) : null}
    </fieldset>
  )
}

/** Single yes/no checkbox (submits "on" when ticked). */
export function CheckboxField(props: {
  label: ReactNode
  name: string
  hint?: ReactNode
  defaultChecked?: boolean
}) {
  const { idFor } = useFormFields()
  const id = idFor(props.name)
  return (
    <div className="flex items-start gap-3">
      <Checkbox
        id={id}
        name={props.name}
        defaultChecked={props.defaultChecked}
        className="mt-0.5"
      />
      <div className="grid gap-0.5">
        <Label htmlFor={id} className="text-sm font-medium text-ink">
          {props.label}
        </Label>
        {props.hint ? <p className="text-xs text-muted-foreground">{props.hint}</p> : null}
      </div>
    </div>
  )
}

/** Two fields side by side on wider screens. */
export function FieldRow({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>
}
