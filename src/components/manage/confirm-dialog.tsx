'use client'

import { LoaderCircle, Trash2 } from 'lucide-react'
import { useTransition, type ReactNode } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { ActionResult } from '@/server/action-result'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** What will be lost, in one or two plain sentences. */
  description: ReactNode
  confirmLabel?: string
  successMessage: string
  onConfirm: () => Promise<ActionResult<unknown>>
  /** Called after a successful delete (e.g. to close the edit dialog behind). */
  onDone?: () => void
}

/** Confirmation for destructive actions only (steering 01: reversible actions never ask). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Delete',
  successMessage,
  onConfirm,
  onDone,
}: Props) {
  const [pending, startTransition] = useTransition()

  const confirm = () =>
    startTransition(async () => {
      const result = await onConfirm()
      if (!result.ok) {
        toast.error(result.error.message)
        return
      }
      toast.success(successMessage)
      onOpenChange(false)
      onDone?.()
    })

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className="rounded-2xl border-line sm:max-w-md">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-xl text-teal">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-row justify-end gap-2">
          <Button
            variant="outline"
            className="h-11"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            Keep it
          </Button>
          <Button variant="destructive" className="press h-11" onClick={confirm} disabled={pending}>
            {pending ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <Trash2 className="size-4" aria-hidden />
            )}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Ghost "Delete" button for the left side of an edit dialog footer. */
export function DeleteButton({
  onClick,
  label = 'Delete',
}: {
  onClick: () => void
  label?: string
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      className="h-11 text-destructive hover:bg-destructive/5 hover:text-destructive"
      onClick={onClick}
    >
      <Trash2 className="size-4" aria-hidden />
      {label}
    </Button>
  )
}
