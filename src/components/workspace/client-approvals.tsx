'use client'

import { BadgeCheck, Check, ImageIcon, LoaderCircle, MessageSquare, PencilLine } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

import { EmptyState } from '@/components/common/empty-state'
import { StatusPill } from '@/components/common/status-pill'
import { Day, Hidden, Timestamp } from '@/components/manage/bits'
import { TextAreaField } from '@/components/manage/fields'
import { FileTile } from '@/components/manage/file-tile'
import { FormDialog } from '@/components/manage/form-dialog'
import { LinkEmbed } from '@/components/manage/link-embed'
import { ListPanel } from '@/components/manage/list-panel'
import { Caption } from '@/components/portal/caption'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { useQuickAction } from '@/hooks/use-quick-action'
import { PLATFORM_LABELS } from '@/lib/constants/content'
import { OPEN_PARAM } from '@/lib/workspace/portal-href'
import {
  approvePostAction,
  requestChangesAction,
} from '@/server/controllers/approvals/approvals.actions'
import type { ApprovalItemDTO } from '@/server/controllers/approvals/approvals.queries'

const itemId = (postId: number) => `approval-${postId}`

/**
 * Client Approvals: a short list of creatives waiting for them. Each row opens in place to
 * show the creative, caption and earlier feedback, with Approve and Ask for changes.
 * `?open=<postId>` opens (and scrolls to) one item, e.g. from the Overview.
 */
export function ClientApprovals({ items }: { items: ApprovalItemDTO[] }) {
  const searchParams = useSearchParams()
  const requested = searchParams.get(OPEN_PARAM)
  const initial =
    items.find((i) => String(i.post.id) === requested) ??
    (items.length === 1 ? items[0] : undefined)
  const [open, setOpen] = useState(initial ? String(initial.post.id) : '')
  const [asking, setAsking] = useState<ApprovalItemDTO | null>(null)

  useEffect(() => {
    if (requested)
      document.getElementById(itemId(Number(requested)))?.scrollIntoView({ block: 'start' })
  }, [requested])

  return (
    <>
      <ListPanel title="Waiting for your approval" count={items.length}>
        {items.length === 0 ? (
          <EmptyState
            icon={BadgeCheck}
            title="You're all caught up"
            description="When new creatives are ready, they appear here with one-tap Approve."
            className="rounded-none border-0 bg-transparent py-12"
          />
        ) : (
          <Accordion type="single" collapsible value={open} onValueChange={setOpen}>
            {items.map((item) => (
              <AccordionItem
                key={item.post.id}
                id={itemId(item.post.id)}
                value={String(item.post.id)}
                className="scroll-mt-24 border-line data-[state=open]:bg-paper/40"
              >
                <AccordionTrigger className="items-center gap-3 rounded-none px-4 py-3 hover:bg-mint/4 hover:no-underline focus-visible:ring-0 sm:px-5">
                  <RowSummary item={item} />
                </AccordionTrigger>
                <AccordionContent className="pb-0">
                  <ApprovalDetails item={item} onAskChanges={() => setAsking(item)} />
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </ListPanel>

      {asking ? (
        <FormDialog
          key={asking.post.id}
          open
          onOpenChange={(next) => !next && setAsking(null)}
          title="Ask for changes"
          description={`Tell us what to change in “${asking.post.title}”.`}
          action={requestChangesAction}
          successMessage="Thanks! We'll make the changes."
          submitLabel="Send"
        >
          <Hidden name="postId" value={asking.post.id} />
          <TextAreaField
            label="What should we change?"
            name="feedback"
            rows={4}
            required
            draftKey={`feedback-${asking.post.id}`}
            placeholder="e.g. Use the red logo and a shorter caption."
          />
        </FormDialog>
      ) : null}
    </>
  )
}

/** The closed row: small preview, title, what and when. */
function RowSummary({ item }: { item: ApprovalItemDTO }) {
  const { post, comments } = item
  const thumb = post.media.find((m) => m.mimeType?.startsWith('image/') && m.url)?.url
  const count = post.media.length + post.links.length

  return (
    <span className="flex min-w-0 flex-1 items-center gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-paper text-muted-foreground">
        {thumb ? (
          // Public R2 URL; images are unoptimized by config.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <ImageIcon className="size-5" aria-hidden />
        )}
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-[15px] font-medium text-ink">{post.title}</span>
        <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs font-normal text-muted-foreground">
          <span>{post.type}</span>
          <span aria-hidden>·</span>
          <Day ymd={post.date} />
          {count > 1 ? (
            <>
              <span aria-hidden>·</span>
              <span>{count} files</span>
            </>
          ) : null}
          {comments.length > 0 ? (
            <>
              <span aria-hidden>·</span>
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="size-3" aria-hidden /> {comments.length}
              </span>
            </>
          ) : null}
        </span>
      </span>
      <StatusPill status={post.status} audience="client" className="hidden sm:inline-flex" />
    </span>
  )
}

/** The open row: the creative, notes, caption, earlier feedback and the two decisions. */
function ApprovalDetails({
  item,
  onAskChanges,
}: {
  item: ApprovalItemDTO
  onAskChanges: () => void
}) {
  const { post, comments } = item
  const quick = useQuickAction()
  const approving = quick.isPending('approve')

  return (
    <div className="border-t border-line">
      <div className="grid gap-4 p-4 sm:p-5">
        <p className="text-sm text-muted-foreground">
          For {post.platforms.map((p) => PLATFORM_LABELS[p]).join(' + ')} on{' '}
          <Day ymd={post.date} withYear />
        </p>

        {post.media.length > 0 ? (
          <div
            className={
              post.media.length === 1 ? 'max-w-sm' : 'grid grid-cols-2 gap-2 sm:grid-cols-3'
            }
          >
            {post.media.map((m) => (
              <FileTile key={m.id} file={m} />
            ))}
          </div>
        ) : null}
        {post.links.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {post.links.map((l) => (
              <LinkEmbed key={l.id} link={l} />
            ))}
          </div>
        ) : null}
        {post.media.length === 0 && post.links.length === 0 ? (
          <p className="rounded-xl bg-paper px-3 py-2.5 text-sm text-muted-foreground">
            The creative is on its way. You can still read the caption.
          </p>
        ) : null}

        {post.instructions ? (
          <p className="rounded-xl bg-ice/50 px-3 py-2.5 text-sm text-ink">{post.instructions}</p>
        ) : null}

        {post.caption ? <Caption text={post.caption} /> : null}

        {comments.length > 0 ? (
          <section className="grid gap-2">
            <h3 className="flex items-center gap-2 font-sans text-sm font-semibold text-ink">
              <MessageSquare className="size-4 text-mint" aria-hidden /> Earlier feedback
            </h3>
            <ul className="grid gap-2">
              {comments.map((c) => (
                <li key={c.id} className="rounded-xl border border-line px-3 py-2 text-sm">
                  <span className="text-xs text-muted-foreground">
                    {c.authorRole === 'client' ? 'You' : 'Team'} · <Timestamp iso={c.createdAt} />
                  </span>
                  <p className="mt-0.5 whitespace-pre-wrap text-ink">{c.body}</p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <footer className="flex flex-wrap gap-2 border-t border-line bg-paper/60 p-3 sm:justify-end sm:p-4">
        <Button
          type="button"
          variant="outline"
          className="press h-12 flex-1 bg-white sm:flex-none"
          onClick={onAskChanges}
        >
          <PencilLine className="size-4" aria-hidden /> Ask for changes
        </Button>
        <Button
          type="button"
          disabled={approving}
          className="press h-12 flex-1 bg-mint text-white hover:bg-mint/90 sm:flex-none sm:px-8"
          onClick={() =>
            quick.run('approve', () => approvePostAction(post.id), 'Approved. Thank you!')
          }
        >
          {approving ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <Check className="size-4" aria-hidden />
          )}
          Approve
        </Button>
      </footer>
    </div>
  )
}
