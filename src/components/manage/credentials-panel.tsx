'use client'

import { Check, Copy, KeyRound } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import type { CredentialsDTO } from '@/server/dto'

/**
 * One-time login details. The password is never stored in plain text, so this is the only
 * chance to copy it. One tap copies a message ready to paste into WhatsApp.
 */
export function CredentialsPanel({ credentials }: { credentials: CredentialsDTO }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    const lines = [
      `Log in at ${window.location.origin}/login`,
      `Email: ${credentials.email}`,
      `Temporary password: ${credentials.tempPassword}`,
    ].filter(Boolean)
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      toast.success('Login details copied')
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.")
    }
  }

  return (
    <div className="rounded-2xl border border-mint/30 bg-mint/5 p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-teal">
        <KeyRound className="size-4" aria-hidden />
        Login details (shown once)
      </div>
      <dl className="mt-3 grid gap-2 text-sm">
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-muted-foreground">Email</dt>
          <dd className="font-medium break-all select-all">{credentials.email}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-muted-foreground">Temporary password</dt>
          <dd className="font-mono text-base font-semibold tracking-wide select-all">
            {credentials.tempPassword}
          </dd>
        </div>
      </dl>
      <Button
        type="button"
        onClick={copy}
        className="press mt-4 h-11 w-full bg-mint text-white hover:bg-mint/90"
      >
        {copied ? (
          <Check className="size-4" aria-hidden />
        ) : (
          <Copy className="size-4" aria-hidden />
        )}
        {copied ? 'Copied' : 'Copy login details'}
      </Button>
      <p className="mt-2 text-xs text-muted-foreground">
        Send these to the client. If they lose them, use Reset password to make new ones.
      </p>
    </div>
  )
}
