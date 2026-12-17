'use client'

import { ArrowRight, Check } from 'lucide-react'
import { useState } from 'react'

import { useWorkspace } from '@/components/shell/workspace-provider'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useCreateParam } from '@/hooks/use-create-param'
import {
  CLIENT_STATUSES,
  CONTENT_TYPES,
  DELIVERABLE_KEYS,
  type Deliverables,
} from '@/lib/constants/content'
import { cn } from '@/lib/utils'
import { onboardClientAction } from '@/server/controllers/clients/clients.actions'
import type { ClientOnboardedDTO, PackageOptionDTO } from '@/server/dto'

import { CredentialsPanel } from './credentials-panel'
import { FieldRow, SelectField, TextAreaField, TextField } from './fields'
import { ActionForm, SubmitButton, useFormFields } from './form-dialog'

/** `?new=client` opens this dialog from anywhere in the workspace (switcher, sidebar "+", Clients page). */
export const NEW_CLIENT_PARAM = 'client'

/** "2 Reels · 4 Posts · 2 Carousels" (zero counts left out). */
export function deliverablesLabel(d: Deliverables): string {
  const parts = CONTENT_TYPES.map((t) => ({ t, n: d[DELIVERABLE_KEYS[t]] }))
    .filter((p) => p.n > 0)
    .map((p) => `${p.n} ${p.t}${p.n === 1 ? '' : 's'}`)
  return parts.length ? parts.join(' · ') : 'No deliverables yet'
}

const totalOf = (d: Deliverables) => d.reel + d.post + d.carousel + d.story

/**
 * Creating a client is one flow (steering 01, rule 4): pick a package and see what it delivers,
 * submit once, then copy the login details. The 30-day calendar is created for you.
 */
export function NewClientDialog() {
  const { shell, selectClient } = useWorkspace()
  const [open, setOpen] = useCreateParam(NEW_CLIENT_PARAM)
  const [done, setDone] = useState<ClientOnboardedDTO | null>(null)

  const close = () => {
    setOpen(false)
    setDone(null)
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogContent className="max-h-[92svh] overflow-y-auto rounded-2xl border-line p-5 sm:max-w-2xl sm:p-6">
        {done ? (
          <>
            <DialogHeader className="text-left">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-mint/15 text-mint">
                <Check className="size-6" aria-hidden />
              </span>
              <DialogTitle className="font-display text-2xl text-teal">
                {done.clientName} is ready
              </DialogTitle>
              <DialogDescription>
                {done.postsCreated} posts are planned for the next 30 days. Copy the login and send
                it to the client.
              </DialogDescription>
            </DialogHeader>
            <CredentialsPanel credentials={done} />
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" className="h-11" onClick={close}>
                Done
              </Button>
              <Button
                className="press h-11 bg-teal text-white hover:bg-teal/90"
                onClick={() => {
                  const id = done.clientId
                  close()
                  selectClient(id)
                }}
              >
                Open {done.clientName}
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            </div>
          </>
        ) : (
          <>
            <DialogHeader className="text-left">
              <DialogTitle className="font-display text-2xl text-teal">Add client</DialogTitle>
              <DialogDescription>
                Their login and a 30-day content calendar are created in one go.
              </DialogDescription>
            </DialogHeader>
            {shell.packages.length === 0 ? (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
                Add a package first (Manage → Packages). Every client needs one.
              </p>
            ) : (
              <ActionForm
                action={onboardClientAction}
                onSuccess={setDone}
                footer={(pending) => (
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" className="h-11" onClick={close}>
                      Cancel
                    </Button>
                    <SubmitButton pending={pending}>
                      {pending ? 'Creating…' : 'Create client'}
                    </SubmitButton>
                  </div>
                )}
              >
                <PackagePicker packages={shell.packages} />
                <FieldRow>
                  <TextField
                    label="Client name"
                    name="name"
                    required
                    autoComplete="organization"
                    placeholder="e.g. Acme Cafe"
                  />
                  <TextField label="Business" name="business" placeholder="e.g. Specialty coffee" />
                </FieldRow>
                <FieldRow>
                  <TextField
                    label="Login email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoCapitalize="none"
                    required
                    hint="The client logs in with this email."
                  />
                  <TextField label="Phone" name="phone" type="tel" inputMode="tel" />
                </FieldRow>
                <FieldRow>
                  <TextField
                    label="Start date"
                    name="startDate"
                    type="date"
                    defaultValue={shell.today}
                    required
                    hint="The calendar starts here."
                  />
                  <SelectField
                    label="Status"
                    name="status"
                    defaultValue="Onboarding"
                    options={CLIENT_STATUSES.map((s) => ({ value: s, label: s }))}
                  />
                </FieldRow>
                <TextAreaField
                  label="Notes (staff only)"
                  name="notes"
                  rows={1}
                  draftKey="new-client-notes"
                />
              </ActionForm>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Package cards with an immediate deliverables preview. */
function PackagePicker({ packages }: { packages: PackageOptionDTO[] }) {
  const { idFor, errorFor } = useFormFields()
  const [selected, setSelected] = useState<number>(packages[0]?.id ?? 0)
  const current = packages.find((p) => p.id === selected)
  const error = errorFor('packageId')

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1.5 text-sm font-medium text-ink">Package</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {packages.map((p) => {
          const id = idFor(`package-${p.id}`)
          const active = p.id === selected
          return (
            <label
              key={p.id}
              htmlFor={id}
              className={cn(
                'relative flex cursor-pointer flex-col rounded-xl border bg-white p-3 transition-colors',
                active
                  ? 'border-mint bg-mint/5 ring-1 ring-mint'
                  : 'border-line hover:border-mint/60',
              )}
            >
              <input
                id={id}
                type="radio"
                name="packageId"
                value={p.id}
                checked={active}
                onChange={() => setSelected(p.id)}
                className="sr-only"
              />
              <span className="font-medium text-ink">{p.name}</span>
              <span className="mt-0.5 text-xs text-muted-foreground">
                {deliverablesLabel(p.deliverables)}
              </span>
              {active ? (
                <Check className="absolute top-3 right-3 size-4 text-mint" aria-hidden />
              ) : null}
            </label>
          )
        })}
      </div>
      {current ? (
        <div className="rounded-xl bg-paper px-3 py-2.5 text-sm" aria-live="polite">
          <p className="font-medium text-teal">
            {totalOf(current.deliverables)} posts planned every 30 days
          </p>
          {current.services.length > 0 ? (
            <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
              {current.services.map((s) => (
                <li key={s}>• {s}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </fieldset>
  )
}
