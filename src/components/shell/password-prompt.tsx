'use client'

import { KeyRound } from 'lucide-react'
import { useState } from 'react'

import { PasswordField } from '@/components/manage/fields'
import { FormDialog } from '@/components/manage/form-dialog'
import { Button } from '@/components/ui/button'
import { MIN_PASSWORD_LENGTH } from '@/lib/constants/manage'
import { setOwnPasswordAction } from '@/server/controllers/account/account.actions'

import { useWorkspace } from './workspace-provider'

/**
 * Shown on every workspace page while the person is still on a temporary password from the
 * team. Once they set their own, the server clears the flag and this disappears for good.
 */
export function PasswordPrompt() {
  const { shell } = useWorkspace()
  const [open, setOpen] = useState(false)
  if (!shell.session.mustChangePassword) return null

  return (
    <>
      <section className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 sm:px-5 nav:mb-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-900">
          <KeyRound className="size-5" aria-hidden />
        </span>
        <p className="min-w-0 flex-1 basis-56 text-sm text-ink">
          <span className="font-medium">You&apos;re using a temporary password.</span>{' '}
          <span className="text-ink/80">Set your own so only you can log in.</span>
        </p>
        <Button
          type="button"
          className="press h-11 rounded-xl bg-teal px-4 text-white hover:bg-teal/90"
          onClick={() => setOpen(true)}
        >
          Set my password
        </Button>
      </section>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Set your password"
        description="You'll use it the next time you log in. Other devices will be signed out."
        action={setOwnPasswordAction}
        successMessage="Password saved. Use it next time you log in."
        submitLabel="Save password"
      >
        <input
          type="hidden"
          name="username"
          value={shell.session.email}
          autoComplete="username"
          readOnly
        />
        <PasswordField
          label="New password"
          name="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        />
        <PasswordField label="Type it again" name="confirm" autoComplete="new-password" required />
      </FormDialog>
    </>
  )
}
