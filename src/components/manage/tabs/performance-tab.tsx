'use client'

import { ChartColumn, Eye, MousePointerClick, UserRoundSearch, Users } from 'lucide-react'
import { useState } from 'react'

import { MonthBars, TrendChart } from '@/components/insights/charts-lazy'
import { Kpi, Panel } from '@/components/insights/kpi'
import { useCreateParam } from '@/hooks/use-create-param'
import { formatMonth } from '@/lib/dates'
import {
  createMetricsAction,
  deleteMetricsAction,
  updateMetricsAction,
} from '@/server/controllers/metrics/metrics.actions'
import type { PerformanceTabDTO } from '@/server/controllers/metrics/metrics.queries'
import type { MetricsDTO } from '@/server/dto'

import { AddButton, Hidden, Pill } from '../bits'
import { ConfirmDialog, DeleteButton } from '../confirm-dialog'
import { FieldRow, TextField } from '../fields'
import { FormDialog } from '../form-dialog'
import { ListPanel } from '../list-panel'
import { Pager } from '../list-toolbar'
import { RecordList } from '../record-list'

const NUMBERS = [
  { key: 'reach', label: 'Reach' },
  { key: 'views', label: 'Views' },
  { key: 'engagement', label: 'Engagement' },
  { key: 'publishedCount', label: 'Published' },
  { key: 'profileVisits', label: 'Profile visits' },
] as const satisfies ReadonlyArray<{ key: keyof MetricsDTO; label: string }>

const fmt = new Intl.NumberFormat('en-IN')

/** Staff Performance tab: one row of numbers per month. Typed numbers are marked as manual. */
export function PerformanceTab({ data, clientId }: { data: PerformanceTabDTO; clientId: number }) {
  const [createOpen, setCreateOpen] = useCreateParam('metrics')
  const [editingId, setEditingId] = useState<number | null>(null)
  const editing = data.list.items.find((m) => m.id === editingId) ?? null

  const latest = data.insights.latest
  const hasNumbers = latest !== null

  return (
    <div className="grid gap-4">
      {hasNumbers ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi
              icon={Users}
              label="Reach"
              value={latest.values.reach}
              change={latest.change.reach}
              note={formatMonth(latest.month)}
            />
            <Kpi
              icon={Eye}
              label="Views"
              value={latest.values.views}
              change={latest.change.views}
              note={formatMonth(latest.month)}
            />
            <Kpi
              icon={MousePointerClick}
              label="Engagement"
              value={latest.values.engagement}
              change={latest.change.engagement}
              note={formatMonth(latest.month)}
            />
            <Kpi
              icon={UserRoundSearch}
              label="Profile visits"
              value={latest.values.profileVisits}
              change={latest.change.profileVisits}
              note={formatMonth(latest.month)}
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title="Reach and views" description="Last 12 months" className="lg:col-span-2">
              <TrendChart data={data.insights.trend} metrics={['reach', 'views']} />
            </Panel>
            <Panel title="Engagement" description="Last 12 months">
              <MonthBars data={data.insights.trend.slice(-6)} metrics={['engagement']} />
            </Panel>
          </div>
          <Panel title="Posts published" description="Per month, as recorded">
            <MonthBars data={data.insights.trend} metrics={['publishedCount']} />
          </Panel>
        </>
      ) : null}

      <ListPanel
        title="Monthly numbers"
        count={data.list.total}
        action={<AddButton label="Add month" onClick={() => setCreateOpen(true)} />}
        footer={
          data.list.pageCount > 1 ? (
            <Pager page={data.list.page} pageCount={data.list.pageCount} className="mt-0" />
          ) : undefined
        }
      >
        <RecordList
          bare
          rows={data.list.items}
          rowKey={(m) => m.id}
          onOpen={(m) => setEditingId(m.id)}
          columns={[
            {
              key: 'month',
              header: 'Month',
              cell: (m) => <span className="font-medium text-ink">{formatMonth(m.month)}</span>,
            },
            ...NUMBERS.map((n) => ({
              key: n.key,
              header: n.label,
              cell: (m: MetricsDTO) => <span className="tabular-nums">{fmt.format(m[n.key])}</span>,
              className: 'text-right',
            })),
            {
              key: 'source',
              header: 'Source',
              cell: (m) => (
                <Pill tone={m.source === 'manual' ? 'ice' : 'mint'}>
                  {m.source === 'manual' ? 'Typed in' : 'Meta'}
                </Pill>
              ),
              hideOnMobile: true,
            },
          ]}
          empty={{
            icon: ChartColumn,
            title: 'No numbers yet',
            description:
              "Type in each month's reach, views and engagement. The client sees them in Performance.",
          }}
        />
      </ListPanel>

      <FormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Add month"
        action={createMetricsAction}
        successMessage="Numbers saved"
        submitLabel="Save"
      >
        <MetricsFields clientId={clientId} month={data.currentMonth} />
      </FormDialog>

      {editing ? (
        <EditMetricsDialog
          key={editing.id}
          row={editing}
          clientId={clientId}
          onClose={() => setEditingId(null)}
        />
      ) : null}
    </div>
  )
}

function MetricsFields({
  clientId,
  month,
  row,
}: {
  clientId: number
  month: string
  row?: MetricsDTO
}) {
  return (
    <>
      <Hidden name="clientId" value={clientId} />
      <TextField
        label="Month"
        name="month"
        type="month"
        defaultValue={row?.month ?? month}
        required
      />
      <FieldRow>
        {NUMBERS.map((n) => (
          <TextField
            key={n.key}
            label={n.label}
            name={n.key}
            type="number"
            inputMode="numeric"
            min={0}
            defaultValue={row?.[n.key] ?? ''}
          />
        ))}
      </FieldRow>
    </>
  )
}

function EditMetricsDialog({
  row,
  clientId,
  onClose,
}: {
  row: MetricsDTO
  clientId: number
  onClose: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  return (
    <>
      <FormDialog
        open
        onOpenChange={(open) => !open && onClose()}
        title={formatMonth(row.month)}
        description={
          row.source === 'manual'
            ? undefined
            : 'Saving replaces the synced numbers with what you type.'
        }
        action={updateMetricsAction}
        successMessage="Numbers saved"
        submitLabel="Save"
        footerStart={<DeleteButton onClick={() => setConfirming(true)} />}
      >
        <Hidden name="id" value={row.id} />
        <MetricsFields clientId={clientId} month={row.month} row={row} />
      </FormDialog>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete ${formatMonth(row.month)}?`}
        description="The numbers for this month are removed."
        successMessage="Month deleted"
        onConfirm={() => deleteMetricsAction(row.id)}
        onDone={onClose}
      />
    </>
  )
}
