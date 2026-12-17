'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'

/** A post caption with one-click Copy (R6.11). */
export function Caption({ text }: { text: string }) {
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
          {copied ? (
            <Check className="size-4" aria-hidden />
          ) : (
            <Copy className="size-4" aria-hidden />
          )}
          {copied ? 'Copied' : 'Copy caption'}
        </Button>
      </div>
      <p className="text-sm whitespace-pre-wrap text-ink">{text}</p>
    </section>
  )
}
