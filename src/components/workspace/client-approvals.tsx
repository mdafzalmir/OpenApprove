'use client'

import { BadgeCheck, Check, Copy, LoaderCircle, MessageSquare, PencilLine } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { EmptyState } from '@/components/common/empty-state'
import { StatusPill } from '@/components/common/status-pill'
import { Day, Hidden, Timestamp } from '@/components/manage/bits'
import { FileTile } from '@/components/manage/file-tile'
import { LinkEmbed } from '@/components/manage/link-embed'
import { TextAreaField } from '@/components/manage/fields'
import { FormDialog } from '@/components/manage/form-dialog'
import { Button } from '@/components/ui/button'
import { useQuickAction } from '@/hooks/use-quick-action'
import { PLATFORM_LABELS } from '@/lib/constants/content'
import { approvePostAction, requestChangesAction } from '@/server/controllers/approvals/approvals.actions'
import type { ApprovalItemDTO } from '@/server/controllers/approvals/approvals.queries'

/** Client Approvals: every creative waiting for them, each with one-tap Approve. */
export function ClientApprovals({ items }: { items: ApprovalItemDTO[] }) {
  const [asking, setAsking] = useState<ApprovalItemDTO | null>(null)

  if (items.length === 0) {
    return (
      <EmptyState
        icon={BadgeCheck}
        title="You're all caught up"
        description="When new creatives are ready, they appear here with one-tap Approve."
      />
    )
  }

  return (
    <>
      <ul className="grid gap-4">
        {items.map((item) => (
          <li key={item.post.id}>
            <ApprovalCard item={item} onAskChanges={() => setAsking(item)} />
          </li>
        ))}
      </ul>

      {asking ? (
        <FormDialog
          key={asking.post.id}
          open
          onOpenChange={(open) => !open && setAsking(null)}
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

function ApprovalCard({ item, onAskChanges }: { item: ApprovalItemDTO; onAskChanges: () => void }) {
  const { post, comments } = item
  const quick = useQuickAction()
  const approving = quick.isPending('approve')

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="grid gap-4 p-4 sm:p-5">
        <header className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-xl">{post.title}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {post.type} · {post.platforms.map((p) => PLATFORM_LABELS[p]).join(' + ')} · <Day ymd={post.date} />
            </p>
          </div>
          <StatusPill status={post.status} audience="client" />
        </header>

        {post.media.length > 0 ? (
          <div className={post.media.length === 1 ? 'max-w-sm' : 'grid grid-cols-2 gap-2 sm:grid-cols-3'}>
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
          <p className="rounded-xl bg-paper px-3 py-2.5 text-sm text-muted-foreground">The creative is on its way. You can still read the caption.</p>
        ) : null}

        {post.instructions ? <p className="rounded-xl bg-ice/50 px-3 py-2.5 text-sm text-ink">{post.instructions}</p> : null}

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
        <Button type="button" variant="outline" className="press h-12 flex-1 bg-white sm:flex-none" onClick={onAskChanges}>
          <PencilLine className="size-4" aria-hidden /> Ask for changes
        </Button>
        <Button
          type="button"
          disabled={approving}
          className="press h-12 flex-1 bg-mint text-white hover:bg-mint/90 sm:flex-none sm:px-8"
          onClick={() => quick.run('approve', () => approvePostAction(post.id), 'Approved. Thank you!')}
        >
          {approving ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
          Approve
        </Button>
      </footer>
    </article>
  )
}

function Caption({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success('Caption copied')
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.")
    }
  }
  return (
    <section className="grid gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-sans text-sm font-semibold text-ink">Caption</h3>
        <Button type="button" variant="ghost" size="sm" className="h-10" onClick={copy}>
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? 'Copied' : 'Copy caption'}
        </Button>
      </div>
      <p className="text-sm whitespace-pre-wrap text-ink">{text}</p>
    </section>
  )
}
