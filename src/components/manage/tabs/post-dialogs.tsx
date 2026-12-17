'use client'

import { LoaderCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { useQuickAction } from '@/hooks/use-quick-action'
import { CONTENT_TYPES, PLATFORM_LABELS, PLATFORMS, type PostStatus } from '@/lib/constants/content'
import { cn } from '@/lib/utils'
import { postHref, type PostOrigin } from '@/lib/workspace/post-href'
import { createPostAction, setPostStatusAction } from '@/server/controllers/posts/posts.actions'
import type { PostDTO, PostDefaultsDTO } from '@/server/dto'

import { Hidden } from '../bits'
import { CheckboxGroupField, FieldRow, SelectField, TextField } from '../fields'
import { FormDialog } from '../form-dialog'

/** The one-click next step for a post, if there is an obvious one. */
export const NEXT_STEP: Partial<Record<PostStatus, { to: PostStatus; label: string }>> = {
  Planned: { to: 'In review', label: 'Send for approval' },
  Draft: { to: 'In review', label: 'Send for approval' },
  'Revision requested': { to: 'In review', label: 'Send again' },
  Approved: { to: 'Scheduled', label: 'Mark Scheduled' },
  Scheduled: { to: 'Published', label: 'Mark Published' },
}

export const typeOptions = CONTENT_TYPES.map((t) => ({ value: t, label: t }))
export const platformOptions = PLATFORMS.map((p) => ({ value: p, label: PLATFORM_LABELS[p] }))

/** One-click status button (Send for approval, Mark Scheduled, Mark Published). Hidden when there is no next step. */
export function NextStepButton({
  post,
  className,
  primary,
}: {
  post: PostDTO
  className?: string
  primary?: boolean
}) {
  const quick = useQuickAction()
  const step = NEXT_STEP[post.status]
  if (!step) return null
  const pending = quick.isPending('status')
  return (
    <Button
      type="button"
      variant={primary ? 'default' : 'outline'}
      size={primary ? 'default' : 'sm'}
      className={cn(
        'press rounded-lg',
        primary ? 'h-11 bg-mint px-5 text-white hover:bg-mint/90' : 'h-10 bg-white',
        className,
      )}
      disabled={pending}
      onClick={(e) => {
        e.stopPropagation()
        quick.run(
          'status',
          () => setPostStatusAction(post.id, step.to),
          `${post.title}: ${step.to}`,
        )
      }}
    >
      {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
      {step.label}
    </Button>
  )
}

/**
 * Short create pop-up: just what is needed to put the item on the calendar. Captions, creatives
 * and comments are added on the post's own page, which opens right after saving.
 */
export function CreatePostDialog({
  open,
  onOpenChange,
  clientId,
  defaults,
  date,
  origin,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  clientId: number
  defaults: PostDefaultsDTO
  /** Pre-filled date (a calendar day); falls back to today + 2. */
  date?: string
  /** Approvals uploads start In review; calendar items start as Draft. */
  origin: PostOrigin
}) {
  const router = useRouter()
  // The pop-up stays open with its spinner until the post's page is ready; leaving the tab closes it.
  const [opening, startOpening] = useTransition()
  const forApproval = origin === 'approvals'
  return (
    <FormDialog
      key={date ?? 'default'}
      open={open}
      onOpenChange={onOpenChange}
      title={forApproval ? 'Upload for approval' : 'Add content'}
      description={
        forApproval
          ? 'Next you add the creative and caption.'
          : 'Saved as a draft. Next you add the caption and creatives.'
      }
      action={createPostAction}
      submitLabel="Continue"
      busy={opening}
      onSuccess={(post) => {
        toast.success('Saved')
        startOpening(() =>
          router.push(postHref(origin, post, origin === 'calendar' ? 'day' : undefined)),
        )
      }}
    >
      <Hidden name="clientId" value={clientId} />
      <Hidden name="status" value={forApproval ? 'In review' : 'Draft'} />
      <Hidden name="instructions" value={defaults.instructions} />
      <TextField
        label="Title"
        name="title"
        required
        placeholder="e.g. Festive offer reel"
        autoFocus
      />
      <FieldRow>
        <TextField
          label="Date"
          name="date"
          type="date"
          defaultValue={date ?? defaults.date}
          required
        />
        <SelectField label="Type" name="type" defaultValue={defaults.type} options={typeOptions} />
      </FieldRow>
      <CheckboxGroupField
        label="Platforms"
        name="platforms"
        options={platformOptions}
        defaultValues={defaults.platforms}
      />
    </FormDialog>
  )
}
