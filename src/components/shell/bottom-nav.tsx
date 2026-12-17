'use client'

import { Ellipsis, LogOut } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { LinkPendingIcon } from '@/components/common/link-pending'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { stayIfSameUrl } from '@/lib/workspace/same-url'
import { logoutAction } from '@/server/controllers/auth/auth.actions'

import { NavBadge } from './nav-badge'
import { useWorkspace } from './workspace-provider'

/**
 * Mobile (< 900px) bottom bar: 4 primary tabs + More (slide-up sheet).
 * Fixed, h-16, z-50, padded for the iOS home indicator.
 */
export function BottomNav() {
  const { navItems, activeTab, badges, hrefFor, shell } = useWorkspace()
  const [moreOpen, setMoreOpen] = useState(false)

  const primary = navItems.filter((i) => i.primary)
  const secondary = navItems.filter((i) => !i.primary)
  const moreActive = secondary.some((i) => i.key === activeTab)
  const moreCount = secondary.reduce((sum, i) => sum + (i.badge ? badges[i.badge] : 0), 0)

  return (
    <nav
      aria-label="Main"
      className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white/95 backdrop-blur-md nav:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
        {primary.map((item) => {
          const active = activeTab === item.key
          return (
            <li key={item.key}>
              <Link
                href={hrefFor(item.key)}
                onClick={(e) => stayIfSameUrl(e, hrefFor(item.key))}
                aria-current={active ? 'page' : undefined}
                className="press flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium"
              >
                <TabIcon active={active} count={item.badge ? badges[item.badge] : 0}>
                  <LinkPendingIcon icon={item.icon} className="size-5" />
                </TabIcon>
                <span className={cn(active ? 'text-teal' : 'text-muted-foreground')}>
                  {item.label}
                </span>
              </Link>
            </li>
          )
        })}
        <li>
          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className="press flex h-full w-full flex-col items-center justify-center gap-1 text-[11px] font-medium"
              >
                <TabIcon active={moreActive} count={moreCount}>
                  <Ellipsis className="size-5" aria-hidden />
                </TabIcon>
                <span className={cn(moreActive ? 'text-teal' : 'text-muted-foreground')}>More</span>
              </button>
            </SheetTrigger>
            <SheetContent
              side="bottom"
              className="pb-safe max-h-[88svh] overflow-y-auto rounded-t-3xl border-line"
            >
              <SheetHeader className="pb-2">
                <SheetTitle className="font-display text-xl text-teal">More</SheetTitle>
                <SheetDescription>{shell.session.email}</SheetDescription>
              </SheetHeader>
              <ul className="grid gap-1 px-3 pb-4">
                {secondary.map((item) => (
                  <li key={item.key}>
                    <Link
                      href={hrefFor(item.key)}
                      onClick={(e) => {
                        setMoreOpen(false)
                        stayIfSameUrl(e, hrefFor(item.key))
                      }}
                      className={cn(
                        'flex h-12 items-center gap-3 rounded-xl px-3 text-base',
                        activeTab === item.key
                          ? 'bg-mint/10 font-medium text-teal'
                          : 'hover:bg-accent',
                      )}
                    >
                      <LinkPendingIcon icon={item.icon} className="size-5" />
                      <span className="flex-1">{item.label}</span>
                      <NavBadge count={item.badge ? badges[item.badge] : 0} />
                    </Link>
                  </li>
                ))}
                <li>
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="flex h-12 w-full items-center gap-3 rounded-xl px-3 text-base text-destructive hover:bg-destructive/5"
                    >
                      <LogOut className="size-5" aria-hidden />
                      Log out
                    </button>
                  </form>
                </li>
              </ul>
            </SheetContent>
          </Sheet>
        </li>
      </ul>
    </nav>
  )
}

/** Icon with the mint pill behind it when active, and a badge dot with the count. */
function TabIcon({
  active,
  count,
  children,
}: {
  active: boolean
  count: number
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        'relative flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200',
        active ? 'bg-mint/15 text-teal' : 'text-muted-foreground',
      )}
    >
      {children}
      <NavBadge count={count} className="absolute -top-1 right-1 h-4 min-w-4 px-1 text-[10px]" />
    </span>
  )
}
