'use client'

import { Building2, KeyRound, LoaderCircle } from 'lucide-react'
import { useState } from 'react'

import { initialsOf } from '@/components/common/agency-mark'
import { Button } from '@/components/ui/button'
import { useCreateParam } from '@/hooks/use-create-param'
import { useQuickAction } from '@/hooks/use-quick-action'
import { CLIENT_STATUSES, type ClientStatus } from '@/lib/constants/content'
import {
  deleteClientAction,
  issueClientLoginAction,
  updateClientAction,
} from '@/server/controllers/clients/clients.actions'
import type { ClientsTabDTO } from '@/server/controllers/clients/clients.queries'
import type { ClientDTO, CredentialsDTO, PackageOptionDTO } from '@/server/dto'

import { AddButton, Day, Hidden, Pill } from '../bits'
import { ConfirmDialog, DeleteButton } from '../confirm-dialog'
import { CredentialsPanel } from '../credentials-panel'
import { CheckboxField, FieldRow, SelectField, TextAreaField, TextField } from '../fields'
import { FormDialog } from '../form-dialog'
import { ListPanel } from '../list-panel'
import { FilterChips, ListToolbar, Pager } from '../list-toolbar'
import { NEW_CLIENT_PARAM } from '../new-client-dialog'
import { RecordList } from '../record-list'

const STATUS_TONE: Record<ClientStatus, 'mint' | 'amber' | 'line'> = {
  Active: 'mint',
  Onboarding: 'amber',
  Paused: 'line',
}
const statusOptions = CLIENT_STATUSES.map((s) => ({ value: s, label: s }))

/** Staff Clients tab: every client, opened in an edit modal (details, package, Meta, login, delete). */
export function ClientsTab({ data }: { data: ClientsTabDTO }) {
  const [, openNew] = useCreateParam(NEW_CLIENT_PARAM)
  // Keep the id, not a copy, so the open dialog shows fresh data after each save.
  const [editingId, setEditingId] = useState<number | null>(null)
  const editing = data.list.items.find((c) => c.id === editingId) ?? null
  const packageName = (id: number | null) => data.packages.find((p) => p.id === id)?.name ?? '-'

  const add = <AddButton label="Add client" onClick={() => openNew(true)} />
  const pages = data.list.pageCount > 1

  return (
    <>
      <ListPanel
        title="Clients"
        count={data.list.total}
        action={add}
        toolbar={
          <ListToolbar
            searchPlaceholder="Search name, business or email"
            total={data.list.total}
            showCount={false}
            className="mb-0"
          >
            <FilterChips
              param="status"
              label="Filter by status"
              allLabel="All"
              options={statusOptions}
            />
          </ListToolbar>
        }
        footer={
          pages ? (
            <Pager page={data.list.page} pageCount={data.list.pageCount} className="mt-0" />
          ) : undefined
        }
      >
        <RecordList
          bare
          rows={data.list.items}
          rowKey={(c) => c.id}
          onOpen={(c) => setEditingId(c.id)}
          columns={[
            {
              key: 'name',
              header: 'Client',
              cell: (c) => (
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-teal/90 font-display text-sm font-semibold text-white"
                  >
                    {initialsOf(c.name)}
                  </span>
                  <span className="grid min-w-0">
                    <span className="truncate font-medium text-ink">{c.name}</span>
                    {c.business ? (
                      <span className="truncate text-xs text-muted-foreground">{c.business}</span>
                    ) : null}
                  </span>
                </span>
              ),
            },
            {
              key: 'package',
              header: 'Package',
              cell: (c) => <span className="text-ink">{packageName(c.packageId)}</span>,
            },
            {
              key: 'status',
              header: 'Status',
              cell: (c) => <Pill tone={STATUS_TONE[c.status]}>{c.status}</Pill>,
            },
            {
              key: 'login',
              header: 'Login',
              cell: (c) =>
                c.login ? (
                  <span className="break-all text-muted-foreground">{c.login.email}</span>
                ) : (
                  <span className="text-amber-700">No login yet</span>
                ),
            },
            {
              key: 'start',
              header: 'Started',
              cell: (c) => <Day ymd={c.startDate} withYear />,
              hideOnMobile: true,
            },
          ]}
          empty={{
            icon: Building2,
            title: data.list.total === 0 && !data.status ? 'No clients yet' : 'No client matches',
            description: 'Each client gets a login and a 30-day calendar when you add them.',
            action: data.list.total === 0 && !data.status ? add : undefined,
          }}
        />
      </ListPanel>
      {editing ? (
        <EditClientDialog
          key={editing.id}
          client={editing}
          packages={data.packages}
          onClose={() => setEditingId(null)}
        />
      ) : null}
    </>
  )
}
function EditClientDialog({
  client,
  packages,
  onClose,
}: {
  client: ClientDTO
  packages: PackageOptionDTO[]
  onClose: () => void
}) {
  const [confirming, setConfirming] = useState(false)

  return (
    <>
      <FormDialog
        open
        onOpenChange={(open) => !open && onClose()}
        wide
        title={client.name}
        description="Changes are saved for this client only."
        action={updateClientAction}
        successMessage="Client saved"
        submitLabel="Save"
        footerStart={<DeleteButton onClick={() => setConfirming(true)} />}
        after={<LoginSection client={client} />}
      >
        <Hidden name="id" value={client.id} />
        <FieldRow>
          <TextField label="Client name" name="name" defaultValue={client.name} required />
          <TextField label="Business" name="business" defaultValue={client.business ?? ''} />
        </FieldRow>
        <FieldRow>
          <TextField
            label="Contact email"
            name="email"
            type="email"
            defaultValue={client.email ?? ''}
          />
          <TextField label="Phone" name="phone" type="tel" defaultValue={client.phone ?? ''} />
        </FieldRow>
        <FieldRow>
          <SelectField
            label="Package"
            name="packageId"
            defaultValue={client.packageId ?? ''}
            placeholder={client.packageId === null ? 'Choose a package' : undefined}
            options={packages.map((p) => ({ value: String(p.id), label: p.name }))}
          />
          <SelectField
            label="Status"
            name="status"
            defaultValue={client.status}
            options={statusOptions}
          />
        </FieldRow>
        <TextField
          label="Start date"
          name="startDate"
          type="date"
          defaultValue={client.startDate}
          required
          hint="Delivery cycles of 30 days start here."
        />
        <TextAreaField
          label="Notes (staff only)"
          name="notes"
          rows={3}
          defaultValue={client.notes ?? ''}
          draftKey={`client-${client.id}-notes`}
        />

        <fieldset className="grid gap-4 rounded-2xl border border-line p-4">
          <legend className="px-1 text-sm font-medium text-teal">
            Meta (Facebook & Instagram)
          </legend>
          <FieldRow>
            <TextField
              label="Facebook Page ID"
              name="metaPageId"
              defaultValue={client.metaPageId ?? ''}
              inputMode="numeric"
            />
            <TextField
              label="Instagram User ID"
              name="metaIgUserId"
              defaultValue={client.metaIgUserId ?? ''}
              inputMode="numeric"
            />
          </FieldRow>
          <TextField
            label="Page access token"
            name="metaAccessToken"
            type="password"
            autoComplete="off"
            placeholder={
              client.metaTokenHint
                ? `Saved (${client.metaTokenHint}). Paste a new one to replace it.`
                : 'Paste the token'
            }
            hint="Encrypted when saved and never shown again."
          />
          {client.metaTokenHint ? (
            <CheckboxField label="Remove the saved token" name="removeMetaToken" />
          ) : null}
        </fieldset>
      </FormDialog>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete ${client.name}?`}
        description="This deletes the client with all their posts, comments, files, requests, tasks, metrics and their login. Files are removed from storage. This can't be undone."
        confirmLabel="Delete client"
        successMessage={`${client.name} was deleted`}
        onConfirm={() => deleteClientAction(client.id)}
        onDone={onClose}
      />
    </>
  )
}

/** Create the client's login or reset its password; the new password is shown once. */
function LoginSection({ client }: { client: ClientDTO }) {
  const { run, isPending } = useQuickAction()
  const [credentials, setCredentials] = useState<CredentialsDTO | null>(null)
  const pending = isPending('login')

  return (
    <section className="mt-2 grid gap-3 border-t border-line pt-4">
      <h3 className="flex items-center gap-2 font-sans text-sm font-semibold text-ink">
        <KeyRound className="size-4 text-mint" aria-hidden /> Client login
      </h3>
      {credentials ? (
        <CredentialsPanel credentials={credentials} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {client.login ? (
              <>
                Logs in as <span className="font-medium text-ink">{client.login.email}</span>
              </>
            ) : client.email ? (
              `No login yet. One will be created for ${client.email}.`
            ) : (
              'No login yet. Add a contact email above and save first.'
            )}
          </p>
          <Button
            type="button"
            variant="outline"
            className="press h-11"
            disabled={pending || (!client.login && !client.email)}
            onClick={() =>
              run('login', () => issueClientLoginAction({ clientId: client.id }), setCredentials)
            }
          >
            {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
            {client.login ? 'Reset password' : 'Create login'}
          </Button>
        </div>
      )}
    </section>
  )
}
