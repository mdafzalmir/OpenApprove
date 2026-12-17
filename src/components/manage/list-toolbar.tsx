'use client'

import { ChevronDown, ChevronLeft, ChevronRight, LoaderCircle, Search, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState, useTransition, type ReactNode } from 'react'

import { LinkPendingIcon } from '@/components/common/link-pending'
import { Button } from '@/components/ui/button'
import { useDebouncedCallback } from '@/hooks/use-debounced-callback'
import { TIMING } from '@/lib/constants/timing'
import { cn } from '@/lib/utils'

import type { Option } from './fields'

/** Navigates to the current URL with some params changed; changing filters resets the page. */
function useParamNavigation() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()

  const go = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '') params.delete(key)
      else params.set(key, value)
    }
    if (!('page' in changes)) params.delete('page')
    params.delete('new')
    const qs = params.toString()
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }

  return { go, pending, searchParams }
}

/** Search box (300ms debounce) plus optional filters. */
export function ListToolbar({
  searchPlaceholder,
  total,
  showCount = true,
  className,
  children,
}: {
  searchPlaceholder?: string
  total: number
  /** Hide the "N items" count (e.g. when a panel header already shows it). */
  showCount?: boolean
  className?: string
  children?: ReactNode
}) {
  const { go, pending, searchParams } = useParamNavigation()
  const [text, setText] = useState(searchParams.get('q') ?? '')
  const search = useDebouncedCallback(
    (value: string) => go({ q: value.trim() || null }),
    TIMING.searchDebounceMs,
  )

  return (
    <div className={cn('mb-4 flex flex-wrap items-center gap-2', className)}>
      {searchPlaceholder ? (
        <div className="relative min-w-0 flex-1 basis-56">
          {pending ? (
            <LoaderCircle
              aria-hidden
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2 animate-spin text-mint"
            />
          ) : (
            <Search
              aria-hidden
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
          )}
          <input
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              search(e.target.value)
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-10 w-full rounded-lg border border-line bg-white pr-10 pl-9 text-base outline-none placeholder:text-muted-foreground focus-visible:border-mint focus-visible:ring-[3px] focus-visible:ring-mint/30 md:text-sm"
          />
          {text ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setText('')
                search.cancel()
                go({ q: null })
              }}
              className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-accent"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>
      ) : null}
      {children}
      {showCount ? (
        <p className="ml-auto text-sm text-muted-foreground tabular-nums" aria-live="polite">
          {total} {total === 1 ? 'item' : 'items'}
        </p>
      ) : null}
    </div>
  )
}

/** Filter dropdown bound to one search param. Shows a spinner while the filtered list loads. */
export function FilterSelect({
  param,
  label,
  allLabel,
  options,
}: {
  param: string
  label: string
  allLabel: string
  options: ReadonlyArray<Option>
}) {
  const { go, pending, searchParams } = useParamNavigation()
  const value = searchParams.get(param) ?? ''
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => go({ [param]: e.target.value || null })}
        className={cn(
          'h-10 appearance-none rounded-lg border border-line bg-white pr-9 pl-3 text-sm outline-none focus-visible:border-mint focus-visible:ring-[3px] focus-visible:ring-mint/30',
          value && 'border-mint bg-mint/5 font-medium text-teal',
        )}
      >
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {pending ? (
        <LoaderCircle
          aria-label="Loading"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-mint"
        />
      ) : (
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
      )}
    </div>
  )
}

/** Segmented filter ("All · Active · Paused") bound to one search param; the clicked chip spins while loading. */
export function FilterChips({
  param,
  label,
  allLabel,
  options,
}: {
  param: string
  label: string
  allLabel: string
  options: ReadonlyArray<Option>
}) {
  const { go, pending, searchParams } = useParamNavigation()
  const value = searchParams.get(param) ?? ''
  const [clicked, setClicked] = useState<string | null>(null)
  const all: Option[] = [{ value: '', label: allLabel }, ...options]

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-white p-0.5"
    >
      {all.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value || 'all'}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              if (active) return
              setClicked(o.value)
              go({ [param]: o.value || null })
            }}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm transition-colors',
              active
                ? 'bg-teal font-medium text-white'
                : 'text-muted-foreground hover:bg-accent hover:text-ink',
            )}
          >
            {pending && clicked === o.value ? (
              <LoaderCircle className="size-3.5 animate-spin" aria-label="Loading" />
            ) : null}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/** Previous / next page links that keep the other params. */
export function Pager({
  page,
  pageCount,
  className,
}: {
  page: number
  pageCount: number
  className?: string
}) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  if (pageCount <= 1) return null

  const hrefFor = (p: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('new')
    if (p <= 1) params.delete('page')
    else params.set('page', String(p))
    const qs = params.toString()
    return qs ? `${pathname}?${qs}` : pathname
  }

  return (
    <nav
      aria-label="Pages"
      className={cn('mt-4 flex items-center justify-between gap-3', className)}
    >
      <PageLink href={hrefFor(page - 1)} disabled={page <= 1}>
        <LinkPendingIcon icon={ChevronLeft} className="size-4" /> Previous
      </PageLink>
      <span className="text-sm text-muted-foreground tabular-nums">
        Page {page} of {pageCount}
      </span>
      <PageLink href={hrefFor(page + 1)} disabled={page >= pageCount}>
        Next <LinkPendingIcon icon={ChevronRight} className="size-4" />
      </PageLink>
    </nav>
  )
}

function PageLink({
  href,
  disabled,
  children,
}: {
  href: string
  disabled: boolean
  children: ReactNode
}) {
  if (disabled) {
    return (
      <Button variant="outline" className="h-10 rounded-lg" disabled>
        {children}
      </Button>
    )
  }
  return (
    <Button asChild variant="outline" className="press h-10 rounded-lg bg-white">
      <Link href={href} scroll={false}>
        {children}
      </Link>
    </Button>
  )
}
