'use client'

import { Package, Users } from 'lucide-react'
import { useState } from 'react'

import { EmptyState } from '@/components/common/empty-state'
import { useCreateParam } from '@/hooks/use-create-param'
import {
  CONTENT_TYPES,
  DELIVERABLE_KEYS,
  MAX_DELIVERABLE_COUNT,
  PACKAGE_LIMITS,
} from '@/lib/constants/content'
import {
  createPackageAction,
  deletePackageAction,
  updatePackageAction,
} from '@/server/controllers/packages/packages.actions'
import type { PackageDTO } from '@/server/dto'

import { AddButton, Hidden } from '../bits'
import { ConfirmDialog, DeleteButton } from '../confirm-dialog'
import { FieldRow, TextAreaField, TextField } from '../fields'
import { FormDialog } from '../form-dialog'
import { deliverablesLabel } from '../new-client-dialog'

/** Settings → Packages: what each package delivers. Add and edit in modals. */
export function PackagesPanel({ packages }: { packages: PackageDTO[] }) {
  const [createOpen, setCreateOpen] = useCreateParam('package')
  const [editing, setEditing] = useState<PackageDTO | null>(null)
  const atMax = packages.length >= PACKAGE_LIMITS.max

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {atMax
            ? `You have the maximum of ${PACKAGE_LIMITS.max} packages. Edit one to change it.`
            : `What each package delivers every 30 days. You can have ${PACKAGE_LIMITS.min} to ${PACKAGE_LIMITS.max}.`}
        </p>
        {atMax ? null : <AddButton label="Add package" onClick={() => setCreateOpen(true)} />}
      </div>
      {packages.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No packages yet"
          description="A package says how many reels, posts, carousels and stories a client gets every 30 days."
          action={<AddButton label="Add package" onClick={() => setCreateOpen(true)} />}
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setEditing(p)}
                className="press flex h-full w-full flex-col rounded-2xl border border-line bg-white p-5 text-left transition-colors hover:border-mint"
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="font-display text-xl text-teal">{p.name}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-ice/70 px-2 py-0.5 text-xs text-ink tabular-nums">
                    <Users className="size-3" aria-hidden />
                    {p.clientCount}
                    <span className="sr-only"> clients</span>
                  </span>
                </span>
                {p.description ? (
                  <span className="mt-1 text-sm text-muted-foreground">{p.description}</span>
                ) : null}
                <span className="mt-4 grid grid-cols-4 gap-2">
                  {CONTENT_TYPES.map((t) => (
                    <span key={t} className="rounded-xl bg-paper px-2 py-2 text-center">
                      <span className="block font-display text-xl text-teal tabular-nums">
                        {p.deliverables[DELIVERABLE_KEYS[t]]}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">{t}s</span>
                    </span>
                  ))}
                </span>
                {p.services.length > 0 ? (
                  <span className="mt-4 grid gap-1 text-sm text-ink">
                    {p.services.map((s) => (
                      <span key={s}>• {s}</span>
                    ))}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      )}

      <PackageDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Add package"
        nextSortOrder={packages.length}
      />
      {editing ? (
        <PackageDialog
          key={editing.id}
          pkg={editing}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          title={editing.name}
        />
      ) : null}
    </div>
  )
}

function PackageDialog({
  pkg,
  open,
  onOpenChange,
  title,
  nextSortOrder = 0,
}: {
  pkg?: PackageDTO
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  nextSortOrder?: number
}) {
  const [confirming, setConfirming] = useState(false)

  return (
    <>
      <FormDialog
        open={open}
        onOpenChange={onOpenChange}
        title={title}
        description={pkg ? deliverablesLabel(pkg.deliverables) : 'Counts are per 30-day cycle.'}
        action={pkg ? updatePackageAction : createPackageAction}
        successMessage={pkg ? 'Package saved' : 'Package added'}
        submitLabel={pkg ? 'Save' : 'Add package'}
        footerStart={pkg ? <DeleteButton onClick={() => setConfirming(true)} /> : undefined}
      >
        {pkg ? <Hidden name="id" value={pkg.id} /> : null}
        <FieldRow>
          <TextField
            label="Name"
            name="name"
            defaultValue={pkg?.name ?? ''}
            required
            placeholder="e.g. Foundation"
          />
          <TextField
            label="Order"
            name="sortOrder"
            type="number"
            min={0}
            defaultValue={pkg?.sortOrder ?? nextSortOrder}
            hint="Lower numbers show first."
          />
        </FieldRow>
        <TextField
          label="Short description"
          name="description"
          defaultValue={pkg?.description ?? ''}
        />
        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-sm font-medium text-ink">Every 30 days</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CONTENT_TYPES.map((t) => (
              <TextField
                key={t}
                label={`${t}s`}
                name={DELIVERABLE_KEYS[t]}
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_DELIVERABLE_COUNT}
                defaultValue={pkg?.deliverables[DELIVERABLE_KEYS[t]] ?? 0}
              />
            ))}
          </div>
        </fieldset>
        <TextAreaField
          label="Services"
          name="services"
          rows={4}
          defaultValue={pkg?.services.join('\n') ?? ''}
          hint="One per line, e.g. Caption writing."
        />
      </FormDialog>
      {pkg ? (
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          title={`Delete ${pkg.name}?`}
          description={
            pkg.clientCount > 0
              ? `${pkg.clientCount} client${pkg.clientCount === 1 ? ' is' : 's are'} on this package. Move them to another package first.`
              : 'Clients will no longer be able to pick it. This cannot be undone.'
          }
          successMessage="Package deleted"
          onConfirm={() => deletePackageAction(pkg.id)}
          onDone={() => onOpenChange(false)}
        />
      ) : null}
    </>
  )
}
