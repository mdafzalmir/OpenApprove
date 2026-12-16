'use client'

import { BadgeCheck, Images } from 'lucide-react'

import { StatusPill } from '@/components/common/status-pill'
import { useCreateParam } from '@/hooks/use-create-param'
import { usePendingPush } from '@/hooks/use-pending-push'
import { PLATFORM_LABELS } from '@/lib/constants/content'
import { postHref } from '@/lib/workspace/post-href'
import type { ApprovalsTabDTO } from '@/server/controllers/posts/posts.queries'

import { AddButton, Day } from '../bits'
import { ListPanel } from '../list-panel'
import { FilterChips, ListToolbar, Pager } from '../list-toolbar'
import { RecordList } from '../record-list'
import { CreatePostDialog, NextStepButton } from './post-dialogs'

/** Staff Approvals tab: creatives waiting on the client, and ones the client asked to change. */
export function ApprovalsTab({ data, clientId }: { data: ApprovalsTabDTO; clientId: number }) {
  const [createOpen, setCreateOpen] = useCreateParam('approval')
  const nav = usePendingPush()
  const add = <AddButton label="Upload for approval" onClick={() => setCreateOpen(true)} />

  return (
    <>
      <ListPanel
        title="Approvals"
        count={data.list.total}
        action={add}
        toolbar={
          <ListToolbar
            searchPlaceholder="Search title or caption"
            total={data.list.total}
            showCount={false}
            className="mb-0"
          >
            <FilterChips
              param="status"
              label="Filter by status"
              allLabel="All"
              options={[
                { value: 'In review', label: 'Waiting on client' },
                { value: 'Revision requested', label: 'Changes requested' },
              ]}
            />
          </ListToolbar>
        }
        footer={
          data.list.pageCount > 1 ? (
            <Pager page={data.list.page} pageCount={data.list.pageCount} className="mt-0" />
          ) : undefined
        }
      >
        <RecordList
          bare
          rows={data.list.items}
          rowKey={(p) => p.id}
          busyKey={
            nav.isPending ? (data.list.items.find((p) => nav.isBusy(p.id))?.id ?? null) : null
          }
          onOpen={(p) => nav.push(postHref('approvals', p), p.id)}
          columns={[
            {
              key: 'title',
              header: 'Content',
              cell: (p) => (
                <span className="grid">
                  <span className="font-medium text-ink">{p.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {p.type} · {p.platforms.map((pl) => PLATFORM_LABELS[pl]).join(' + ')}
                  </span>
                </span>
              ),
            },
            { key: 'date', header: 'Date', cell: (p) => <Day ymd={p.date} /> },
            { key: 'status', header: 'Status', cell: (p) => <StatusPill status={p.status} /> },
            {
              key: 'media',
              header: 'Creatives',
              cell: (p) => (
                <span className="inline-flex items-center gap-1.5 text-muted-foreground tabular-nums">
                  <Images className="size-4" aria-hidden />
                  {p.media.length + p.links.length}
                </span>
              ),
              hideOnMobile: true,
            },
          ]}
          actions={(p) => <NextStepButton post={p} />}
          empty={{
            icon: BadgeCheck,
            title: 'Nothing waiting for approval',
            description:
              'Upload a creative for approval and it waits here until the client answers.',
            action: add,
          }}
        />
      </ListPanel>

      <CreatePostDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        clientId={clientId}
        defaults={data.defaults}
        origin="approvals"
      />
    </>
  )
}
