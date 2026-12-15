import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

interface Props {
  title: string
  description?: ReactNode
  /** Primary action for the page (one per screen, steering 01). */
  action?: ReactNode
  className?: string
}

export function PageHeader({ title, description, action, className }: Props) {
  return (
    <header className={cn('mb-6 flex flex-wrap items-end justify-between gap-4 nav:mb-8', className)}>
      <div className="min-w-0">
        <h1 className="text-3xl nav:text-4xl">{title}</h1>
        {description ? <p className="mt-1.5 text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  )
}
