'use client'

import { ArrowLeft, Images, Link2, MessageSquare, PencilLine, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'

import { LinkPendingIcon } from '@/components/common/link-pending'
import { StatusPill } from '@/components/common/status-pill'
import { useWorkspace } from '@/components/shell/workspace-provider'
import { Button } from '@/components/ui/button'
import { useQuickAction } from '@/hooks/use-quick-action'
import { PLATFORM_LABELS, POST_STATUSES } from '@/lib/constants/content'
import { MAX_CREATIVE_LINKS } from '@/lib/constants/manage'
import { UPLOAD_MAX_BYTES, formatBytes } from '@/lib/constants/uploads'
import { formatDay } from '@/lib/dates'
import { cn } from '@/lib/utils'
import type { PostOrigin } from '@/lib/workspace/post-href'
import { finalizeMediaAction } from '@/server/controllers/files/files.actions'
import {
  addCommentAction,
  addPostLinkAction,
  deleteCommentAction,
  deletePostAction,
  removePostLinkAction,
  removePostMediaAction,
  updatePostAction,
} from '@/server/controllers/posts/posts.actions'
import type { PostPageDTO } from '@/server/controllers/posts/posts.queries'
import type { CommentDTO, PostDTO } from '@/server/dto'

import { Hidden, Pill, Timestamp } from '../bits'
import { ConfirmDialog } from '../confirm-dialog'
import { FileTile } from '../file-tile'
import { CheckboxGroupField, FieldRow, SelectField, TextAreaField, TextField } from '../fields'
import { ActionForm, SubmitButton, useFormFields } from '../form-dialog'
import { LinkEmbed } from '../link-embed'
import { NextStepButton, platformOptions, typeOptions } from '../tabs/post-dialogs'
import { UploadButton } from '../upload-button'

const statusOptions = POST_STATUSES.map((s) => ({ value: s, label: s }))
const ORIGIN_LABEL: Record<PostOrigin, string> = { calendar: 'Calendar', approvals: 'Approvals' }

/**
 * Staff page for one post: creatives and comments on the left, details on the right.
 * On phones: creatives, details, comments.
 */
export function PostPage({
  data,
  origin,
  backHref,
}: {
  data: PostPageDTO
  origin: PostOrigin
  backHref: string
}) {
  const { post } = data
  const { shell } = useWorkspace()
  const clientName = shell.clients.find((c) => c.id === post.clientId)?.name
  const meta = [
    clientName,
    post.type,
    post.date ? formatDay(post.date, { withYear: true }) : null,
    post.platforms.map((p) => PLATFORM_LABELS[p]).join(' + '),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="animate-page-in">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-teal"
          >
            <LinkPendingIcon icon={ArrowLeft} className="size-4" /> {ORIGIN_LABEL[origin]}
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl wrap-break-word nav:text-3xl">{post.title}</h1>
            <StatusPill status={post.status} />
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">{meta}</p>
        </div>
        <NextStepButton post={post} primary />
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <CreativesSection post={post} storageReady={data.storageReady} />
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <DetailsSection post={post} backHref={backHref} />
        </div>
        <CommentsSection postId={post.id} comments={data.comments} />
      </div>
    </div>
  )
}

/** Section card: header bar, body, optional bottom bar. */
function Card({
  title,
  icon: Icon,
  count,
  children,
  bar,
  bodyClassName,
}: {
  title: string
  icon: typeof Images
  count?: number
  children: ReactNode
  /** Bottom action bar (add creative, write a comment...). */
  bar?: ReactNode
  bodyClassName?: string
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-white">
      <header className="flex items-center gap-2 border-b border-line px-4 py-2.5">
        <Icon className="size-4 text-mint" aria-hidden />
        <h2 className="font-sans text-sm font-semibold text-ink">{title}</h2>
        {count !== undefined ? (
          <span className="rounded-full bg-ice/70 px-1.5 text-xs text-ink tabular-nums">
            {count}
          </span>
        ) : null}
      </header>
      <div className={cn('p-4', bodyClassName)}>{children}</div>
      {bar ? <div className="border-t border-line bg-paper/50 px-4 py-3">{bar}</div> : null}
    </section>
  )
}

function DetailsSection({ post, backHref }: { post: PostDTO; backHref: string }) {
  const [deleting, setDeleting] = useState(false)
  return (
    <Card title="Details" icon={PencilLine}>
      {/* Keyed by status: a one-click status change elsewhere on the page refreshes the form. */}
      <ActionForm
        key={post.status}
        action={updatePostAction}
        successMessage="Saved"
        className="gap-3"
        footer={(pending) => (
          <div className="grid gap-1 pt-1">
            <SubmitButton pending={pending} className="w-full">
              Save changes
            </SubmitButton>
            <Button
              type="button"
              variant="ghost"
              className="h-10 text-destructive hover:bg-destructive/5 hover:text-destructive"
              onClick={() => setDeleting(true)}
            >
              <Trash2 className="size-4" aria-hidden /> Delete post
            </Button>
          </div>
        )}
      >
        <Hidden name="id" value={post.id} />
        <Hidden name="clientId" value={post.clientId ?? 0} />
        <TextField label="Title" name="title" defaultValue={post.title} required />
        <FieldRow>
          <TextField label="Date" name="date" type="date" defaultValue={post.date} required />
          <SelectField label="Type" name="type" defaultValue={post.type} options={typeOptions} />
        </FieldRow>
        <CheckboxGroupField
          label="Platforms"
          name="platforms"
          options={platformOptions}
          defaultValues={post.platforms}
        />
        <SelectField
          label="Status"
          name="status"
          defaultValue={post.status}
          options={statusOptions}
        />
        <TextAreaField
          label="Caption"
          name="caption"
          rows={2}
          defaultValue={post.caption ?? ''}
          draftKey={`post-${post.id}-caption`}
        />
        <TextAreaField
          label="Note for the client"
          name="instructions"
          rows={2}
          defaultValue={post.instructions ?? ''}
          hint="Shown to the client next to the creative."
        />
      </ActionForm>
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete “${post.title}”?`}
        description="The post, its creatives and its comments are deleted. This can't be undone."
        confirmLabel="Delete post"
        successMessage="Post deleted"
        onConfirm={() => deletePostAction(post.id, backHref)}
      />
    </Card>
  )
}

/** "Add link" submit that sits next to the inputs (reads the form's pending state). */
function AddLinkButton() {
  const { pending } = useFormFields()
  return (
    <SubmitButton pending={pending} className="h-11 min-w-0 px-4">
      {pending ? null : <Link2 className="size-4" aria-hidden />} Add
    </SubmitButton>
  )
}

function CreativesSection({ post, storageReady }: { post: PostDTO; storageReady: boolean }) {
  const [removingMedia, setRemovingMedia] = useState<number | null>(null)
  const [linkFormKey, setLinkFormKey] = useState(0)
  const quick = useQuickAction()
  const clientId = post.clientId ?? 0
  const total = post.media.length + post.links.length
  const linksFull = post.links.length >= MAX_CREATIVE_LINKS

  return (
    <Card
      title="Creatives"
      icon={Images}
      count={total}
      bodyClassName={total === 0 ? 'py-6' : 'grid gap-3'}
      bar={
        <div className="grid gap-3">
          <UploadButton
            target="media"
            clientId={post.clientId}
            label="Upload file"
            storageReady={storageReady}
            finalize={(key) =>
              finalizeMediaAction({
                key,
                clientId,
                category: 'approval_creative',
                postId: post.id,
                assetRequestId: null,
              })
            }
            onDone={() => toast.success('Creative added')}
          />
          {linksFull ? (
            <p className="text-sm text-muted-foreground">
              This post has the maximum of {MAX_CREATIVE_LINKS} links.
            </p>
          ) : (
            <ActionForm
              key={linkFormKey}
              action={addPostLinkAction}
              successMessage="Link added"
              onSuccess={() => setLinkFormKey((k) => k + 1)}
              className="gap-1.5"
              footer={() => (
                <p className="text-xs text-muted-foreground">
                  Over {formatBytes(UPLOAD_MAX_BYTES)}? Paste a Google Drive, YouTube (unlisted),
                  Instagram, Vimeo or Loom link.
                </p>
              )}
            >
              <Hidden name="postId" value={post.id} />
              <div className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_auto]">
                <TextField
                  label="Or paste a link"
                  name="url"
                  type="url"
                  inputMode="url"
                  autoCapitalize="none"
                  placeholder="https://…"
                />
                <TextField label="Name (optional)" name="label" placeholder="Final cut" />
                <AddLinkButton />
              </div>
            </ActionForm>
          )}
        </div>
      }
    >
      {total === 0 ? (
        <p className="text-center text-sm text-muted-foreground">
          No creative yet. Upload the file the client should approve, or paste a link below.
        </p>
      ) : (
        <>
          {post.media.length > 0 ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
              {post.media.map((m) => (
                <FileTile
                  key={m.id}
                  file={m}
                  onRemove={() => setRemovingMedia(m.id)}
                  removeLabel="Remove creative"
                />
              ))}
            </div>
          ) : null}
          {post.links.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {post.links.map((l) => (
                <LinkEmbed
                  key={l.id}
                  link={l}
                  removing={quick.isPending(`link-${l.id}`)}
                  onRemove={() =>
                    quick.run(
                      `link-${l.id}`,
                      () => removePostLinkAction(post.id, l.id),
                      'Link removed',
                    )
                  }
                />
              ))}
            </div>
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={removingMedia !== null}
        onOpenChange={(open) => !open && setRemovingMedia(null)}
        title="Remove this creative?"
        description="The file is deleted from storage."
        confirmLabel="Remove"
        successMessage="Creative removed"
        onConfirm={() => removePostMediaAction(post.id, removingMedia ?? 0)}
      />
    </Card>
  )
}

function CommentsSection({ postId, comments }: { postId: number; comments: CommentDTO[] }) {
  const [formKey, setFormKey] = useState(0)
  const [deleting, setDeleting] = useState<number | null>(null)

  return (
    <Card
      title="Comments"
      icon={MessageSquare}
      count={comments.length}
      bodyClassName={comments.length === 0 ? 'py-3' : 'p-0'}
      bar={
        <ActionForm
          key={formKey}
          action={addCommentAction}
          onSuccess={() => setFormKey((k) => k + 1)}
          successMessage="Comment added"
          className="gap-2"
          footer={(pending) => (
            <div className="flex justify-end">
              <SubmitButton pending={pending} className="h-10 min-w-0 px-4">
                Comment
              </SubmitButton>
            </div>
          )}
        >
          <Hidden name="postId" value={postId} />
          <TextAreaField
            label="Add a comment"
            name="body"
            rows={2}
            draftKey={`comment-${postId}`}
          />
        </ActionForm>
      }
    >
      {comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No comments yet. Client feedback appears here.
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {comments.map((c) => (
            <li key={c.id} className="group px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-medium text-ink">{c.authorName ?? 'Someone'}</span>
                {c.authorRole ? (
                  <Pill tone={c.authorRole === 'client' ? 'sky' : 'ice'}>
                    {c.authorRole === 'client' ? 'Client' : 'Team'}
                  </Pill>
                ) : null}
                <Timestamp iso={c.createdAt} />
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  className="ml-auto size-8 text-muted-foreground opacity-60 group-hover:opacity-100 hover:text-destructive focus-visible:opacity-100"
                  aria-label="Delete comment"
                  onClick={() => setDeleting(c.id)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
              <p className="mt-0.5 text-sm whitespace-pre-wrap text-ink">{c.body}</p>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this comment?"
        description="It disappears for everyone."
        successMessage="Comment deleted"
        onConfirm={() => deleteCommentAction(deleting ?? 0)}
      />
    </Card>
  )
}
