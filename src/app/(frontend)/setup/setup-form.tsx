'use client'

import { Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { useActionState, useState, type ComponentProps } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MIN_PASSWORD_LENGTH } from '@/lib/constants/manage'
import { createFirstStaffAction, type LoginState } from '@/server/controllers/auth/auth.actions'

/** Owner signup: name, email, password twice. The server action logs in and redirects. */
export function SetupForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(createFirstStaffAction, null)
  // Controlled so a failed submit keeps what was typed (React resets plain form fields).
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')

  const error = state && !state.ok ? state.error : null
  const fieldError = (field: string) => error?.fieldErrors?.[field]?.[0]

  return (
    <form action={formAction} className="mt-8 space-y-5" noValidate>
      <Field id="name" label="Your name" error={fieldError('name')}>
        <Input
          id="name"
          name="name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
          className="h-12 bg-white text-base"
        />
      </Field>

      <Field id="email" label="Email" error={fieldError('email')}>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-12 bg-white text-base"
          aria-invalid={Boolean(fieldError('email'))}
        />
      </Field>

      <Field id="password" label="Password" hint={`At least ${MIN_PASSWORD_LENGTH} characters.`} error={fieldError('password')}>
        <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} aria-invalid={Boolean(fieldError('password'))} />
      </Field>

      <Field id="confirm" label="Type it again" error={fieldError('confirm')}>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required aria-invalid={Boolean(fieldError('confirm'))} />
      </Field>

      {error && !error.fieldErrors ? (
        <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error.message}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="press h-12 w-full text-base" disabled={pending}>
        {pending ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : null}
        {pending ? 'Creating your account…' : 'Create account'}
      </Button>
    </form>
  )
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

/** Password box with show/hide, same look as the login form. */
function PasswordInput(props: Omit<ComponentProps<'input'>, 'type'>) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className="h-12 bg-white pr-12 text-base" />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted-foreground hover:text-ink"
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
      </button>
    </div>
  )
}
