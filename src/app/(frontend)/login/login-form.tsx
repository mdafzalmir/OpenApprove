'use client'

import { Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { useActionState, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { loginAction, type LoginState } from '@/server/controllers/auth/auth.actions'

/** Email + password form. The server action redirects on success. */
export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, null)
  const [showPassword, setShowPassword] = useState(false)

  const error = state && !state.ok ? state.error : null
  const fieldError = (name: string) => error?.fieldErrors?.[name]?.[0]

  return (
    <form action={formAction} className="mt-8 space-y-5" noValidate>
      {next ? <input type="hidden" name="next" value={next} /> : null}

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          className="h-12 bg-white text-base"
          aria-invalid={Boolean(fieldError('email'))}
          aria-describedby={fieldError('email') ? 'email-error' : undefined}
        />
        {fieldError('email') ? (
          <p id="email-error" className="text-sm text-destructive">
            {fieldError('email')}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            className="h-12 bg-white pr-12 text-base"
            aria-invalid={Boolean(fieldError('password'))}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted-foreground hover:text-ink"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        </div>
        {fieldError('password') ? (
          <p className="text-sm text-destructive">{fieldError('password')}</p>
        ) : null}
      </div>

      {error && !error.fieldErrors ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error.message}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="press h-12 w-full text-base" disabled={pending}>
        {pending ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : null}
        {pending ? 'Logging in…' : 'Log in'}
      </Button>
    </form>
  )
}
