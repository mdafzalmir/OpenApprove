'use client'

import { Building, FlaskConical, History, KeyRound, Package, Pencil, Trash2 } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState, useTransition } from 'react'

import { useWorkspace } from '@/components/shell/workspace-provider'
import { Button } from '@/components/ui/button'
import { MIN_PASSWORD_LENGTH } from '@/lib/constants/manage'
import { changeOwnPasswordAction } from '@/server/controllers/account/account.actions'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  removeDemoDataAction,
  updateSettingsAction,
} from '@/server/controllers/settings/settings.actions'
import type { SettingsTabDTO } from '@/server/controllers/settings/settings.queries'
import type { ActivityDTO, AgencySettingsDTO } from '@/server/dto'

import { ClientName, Pill, Timestamp } from '../bits'
import { ConfirmDialog } from '../confirm-dialog'
import { FieldRow, PasswordField, TextAreaField, TextField } from '../fields'
import { ActionForm, FormDialog, SubmitButton } from '../form-dialog'
import { ListToolbar, Pager } from '../list-toolbar'
import { RecordList } from '../record-list'
import { PackagesPanel } from './packages-panel'

const SECTIONS = ['agency', 'packages', 'account', 'activity'] as const
type Section = (typeof SECTIONS)[number]

/**
 * Staff Settings tab: one-time setup (agency details, packages) and the activity log.
 * The open section is kept in `?section=` so links and paging stay on it.
 */
export function SettingsTab({ data }: { data: SettingsTabDTO }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()
  const raw = searchParams.get('section')
  const section: Section = SECTIONS.includes(raw as Section) ? (raw as Section) : 'agency'

  const choose = (next: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('section', next)
    // Search and paging belong to the activity list only.
    params.delete('q')
    params.delete('page')
    startTransition(() => router.replace(`${pathname}?${params.toString()}`, { scroll: false }))
  }

  return (
    <div className="grid gap-5">
      {data.demo.clients.length > 0 ? <DemoDataCard clients={data.demo.clients} /> : null}
      <SettingsSections section={section} choose={choose} data={data} />
    </div>
  )
}

/**
 * Shown only while the sample clients exist. Removing them is one way: the card and the
 * seeder's demo data are gone for good afterwards.
 */
function DemoDataCard({ clients }: { clients: SettingsTabDTO['demo']['clients'] }) {
  const [confirming, setConfirming] = useState(false)
  return (
    <section className="flex flex-wrap items-start gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-900">
        <FlaskConical className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 basis-64">
        <h2 className="font-sans text-base font-semibold text-ink">You are looking at demo data</h2>
        <p className="mt-1 text-sm text-ink/80">
          {clients.map((c) => c.name).join(', ')} and their posts, approvals, requests, tasks and
          numbers were added so you can try the portal. When you are ready for real clients, remove
          them in one click. Your agency details and packages stay.
        </p>
        <p className="mt-1.5 text-xs text-muted-foreground">
          The demo staff login (staff@example.com) is kept so you can still sign in. Give it a new
          password before you invite anyone.
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        className="press h-11 border-destructive/30 bg-white text-destructive hover:bg-destructive/5 hover:text-destructive"
        onClick={() => setConfirming(true)}
      >
        <Trash2 className="size-4" aria-hidden /> Remove demo data
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Remove all demo data?"
        description={`This deletes ${clients.length} demo client${clients.length === 1 ? '' : 's'} with their content, files and logins. Demo data will not be added again. Real clients are not touched.`}
        confirmLabel="Remove demo data"
        successMessage="Demo data removed"
        onConfirm={removeDemoDataAction}
      />
    </section>
  )
}

function SettingsSections({
  section,
  choose,
  data,
}: {
  section: Section
  choose: (next: string) => void
  data: SettingsTabDTO
}) {
  return (
    <Tabs value={section} onValueChange={choose} className="gap-5">
      <TabsList className="h-auto! w-full [scrollbar-width:none] justify-start gap-1 overflow-x-auto overflow-y-hidden rounded-xl border border-line bg-white p-1 sm:w-fit [&::-webkit-scrollbar]:hidden">
        <TabsTrigger
          value="agency"
          className="h-9 rounded-lg px-3 data-[state=active]:bg-mint/10 data-[state=active]:text-teal"
        >
          <Building aria-hidden /> Agency
        </TabsTrigger>
        <TabsTrigger
          value="packages"
          className="h-9 rounded-lg px-3 data-[state=active]:bg-mint/10 data-[state=active]:text-teal"
        >
          <Package aria-hidden /> Packages
        </TabsTrigger>
        <TabsTrigger
          value="account"
          className="h-9 rounded-lg px-3 data-[state=active]:bg-mint/10 data-[state=active]:text-teal"
        >
          <KeyRound aria-hidden /> My account
        </TabsTrigger>
        <TabsTrigger
          value="activity"
          className="h-9 rounded-lg px-3 data-[state=active]:bg-mint/10 data-[state=active]:text-teal"
        >
          <History aria-hidden /> Activity
        </TabsTrigger>
      </TabsList>
      <TabsContent value="agency">
        <AgencyPanel settings={data.settings} />
      </TabsContent>
      <TabsContent value="packages">
        <PackagesPanel packages={data.packages} />
      </TabsContent>
      <TabsContent value="account">
        <AccountPanel />
      </TabsContent>
      <TabsContent value="activity">
        <ActivityPanel activity={data.activity} />
      </TabsContent>
    </Tabs>
  )
}

function AgencyPanel({ settings }: { settings: AgencySettingsDTO }) {
  const [editing, setEditing] = useState(false)
  const rows: Array<[string, string | null]> = [
    ['Agency name', settings.agencyName],
    ['Tagline', settings.tagline],
    ['Phone', settings.contactPhone],
    ['WhatsApp', settings.contactWhatsApp],
    ['Email', settings.contactEmail],
    ['Default note for clients', settings.defaultInstructions],
  ]

  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl">Agency details</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Shown on the login page and to clients. Nothing here is hard-coded.
          </p>
        </div>
        <Button variant="outline" className="press h-11 bg-white" onClick={() => setEditing(true)}>
          <Pencil className="size-4" aria-hidden /> Edit
        </Button>
      </div>
      <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 text-sm wrap-break-word text-ink">
              {value || <span className="text-muted-foreground">Not set</span>}
            </dd>
          </div>
        ))}
      </dl>

      <FormDialog
        open={editing}
        onOpenChange={setEditing}
        wide
        title="Agency details"
        action={updateSettingsAction}
        successMessage="Settings saved"
        submitLabel="Save"
      >
        <FieldRow>
          <TextField
            label="Agency name"
            name="agencyName"
            defaultValue={settings.agencyName}
            required
          />
          <TextField label="Tagline" name="tagline" defaultValue={settings.tagline ?? ''} />
        </FieldRow>
        <FieldRow>
          <TextField
            label="Phone"
            name="contactPhone"
            type="tel"
            defaultValue={settings.contactPhone ?? ''}
          />
          <TextField
            label="WhatsApp number"
            name="contactWhatsApp"
            inputMode="numeric"
            defaultValue={settings.contactWhatsApp ?? ''}
            hint="Digits with the country code, e.g. 919876543210."
          />
        </FieldRow>
        <TextField
          label="Email"
          name="contactEmail"
          type="email"
          defaultValue={settings.contactEmail ?? ''}
        />
        <TextAreaField
          label="Default note for clients"
          name="defaultInstructions"
          rows={3}
          defaultValue={settings.defaultInstructions}
          hint="Pre-filled on every new post. You can change it per post."
        />
      </FormDialog>
    </section>
  )
}

/** Staff: change your own password at any time (the current one is checked first). */
function AccountPanel() {
  const { shell } = useWorkspace()
  // A new key after each save empties the password boxes.
  const [formKey, setFormKey] = useState(0)

  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <h2 className="text-xl">Change password</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        You log in as <span className="font-medium text-ink">{shell.session.email}</span>. Saving signs you out on your other devices.
      </p>
      <ActionForm
        key={formKey}
        action={changeOwnPasswordAction}
        successMessage="Password changed"
        onSuccess={() => setFormKey((k) => k + 1)}
        className="mt-5 max-w-md"
        footer={(pending) => (
          <div>
            <SubmitButton pending={pending}>Save password</SubmitButton>
          </div>
        )}
      >
        <input type="hidden" name="username" value={shell.session.email} autoComplete="username" readOnly />
        <PasswordField label="Current password" name="current" autoComplete="current-password" required />
        <PasswordField
          label="New password"
          name="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        />
        <PasswordField label="Type it again" name="confirm" autoComplete="new-password" required />
      </ActionForm>
    </section>
  )
}

const ACTOR_LABEL: Record<NonNullable<ActivityDTO['actorRole']>, string> = {
  staff: 'Team',
  client: 'Client',
  system: 'System',
}

function ActivityPanel({ activity }: { activity: SettingsTabDTO['activity'] }) {
  return (
    <div>
      <ListToolbar searchPlaceholder="Search activity" total={activity.total} />
      <RecordList
        rows={activity.items}
        rowKey={(a) => a.id}
        columns={[
          {
            key: 'message',
            header: 'What happened',
            cell: (a) => <span className="text-ink">{a.message}</span>,
          },
          { key: 'client', header: 'Client', cell: (a) => <ClientName id={a.clientId} /> },
          {
            key: 'who',
            header: 'By',
            cell: (a) =>
              a.actorRole ? (
                <Pill tone={a.actorRole === 'client' ? 'sky' : 'ice'}>
                  {ACTOR_LABEL[a.actorRole]}
                </Pill>
              ) : (
                '-'
              ),
          },
          { key: 'when', header: 'When', cell: (a) => <Timestamp iso={a.createdAt} /> },
        ]}
        empty={{
          icon: History,
          title: 'No activity yet',
          description: 'Every change to posts, files, requests and tasks is listed here.',
        }}
      />
      <Pager page={activity.page} pageCount={activity.pageCount} />
    </div>
  )
}
