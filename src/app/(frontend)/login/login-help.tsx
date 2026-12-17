'use client'

import { Mail, Phone } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { FaWhatsapp } from 'react-icons/fa6'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { passwordHelpMessage } from '@/lib/constants/app'
import type { AgencySettingsDTO } from '@/server/dto'

type Contact = Pick<AgencySettingsDTO, 'agencyName' | 'contactWhatsApp' | 'contactPhone' | 'contactEmail'>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * "Forgot your password?" under the login form. WhatsApp and email open with a ready-made
 * message that includes the person's login email, so staff can find them in Clients and reset
 * the password. Nothing is sent from the portal itself.
 */
export function LoginHelp({ contact }: { contact: Contact }) {
  const whatsapp = contact.contactWhatsApp?.replace(/\D/g, '') || null
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (!whatsapp && !contact.contactPhone && !contact.contactEmail) return null

  // A phone number alone cannot carry a message, so it stays a plain call link.
  if (!whatsapp && !contact.contactEmail) {
    return (
      <p className="mt-8 text-sm text-muted-foreground">
        Forgot your password?{' '}
        <a className="font-medium text-teal underline-offset-4 hover:underline" href={`tel:${contact.contactPhone}`}>
          <Phone className="mr-1 inline size-3.5" aria-hidden />
          Call {contact.contactPhone}
        </a>
      </p>
    )
  }

  const openDialog = () => {
    // Reuse what they already typed in the login form, if anything.
    const typed = (document.getElementById('email') as HTMLInputElement | null)?.value.trim() ?? ''
    setEmail(typed)
    setError(null)
    setOpen(true)
  }

  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const value = email.trim().toLowerCase()
    if (!EMAIL_RE.test(value)) {
      setError('Enter the email you log in with, so the team can find your account.')
      return
    }
    const message = passwordHelpMessage(contact.agencyName, value)
    const href = whatsapp
      ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`
      : `mailto:${contact.contactEmail}?subject=${encodeURIComponent('Password reset')}&body=${encodeURIComponent(message)}`
    window.open(href, '_blank', 'noopener,noreferrer')
    setOpen(false)
  }

  return (
    <>
      <p className="mt-8 text-sm text-muted-foreground">
        Forgot your password?{' '}
        <button type="button" onClick={openDialog} className="font-medium text-teal underline-offset-4 hover:underline">
          {whatsapp ? 'Message us on WhatsApp' : `Email ${contact.contactEmail}`}
        </button>
      </p>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-2xl border-line p-5 sm:max-w-md sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-2xl text-teal">Ask for a new password</DialogTitle>
            <DialogDescription>
              {whatsapp
                ? 'Type the email you log in with. WhatsApp opens with your request ready to send.'
                : 'Type the email you log in with. Your email app opens with your request ready to send.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={send} noValidate className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="help-email">Your login email</Label>
              <Input
                id="help-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setError(null)
                }}
                className="h-12 bg-white text-base"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'help-email-error' : undefined}
                autoFocus
              />
              {error ? (
                <p id="help-email-error" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
            </div>

            <Button type="submit" size="lg" className="press h-12 w-full bg-mint text-base text-white hover:bg-mint/90">
              {whatsapp ? <FaWhatsapp className="size-5" aria-hidden /> : <Mail className="size-5" aria-hidden />}
              {whatsapp ? 'Open WhatsApp' : 'Open email'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
