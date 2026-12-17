'use client'

import { ExternalLink, Link2, LoaderCircle, X } from 'lucide-react'
import { FaFacebook, FaGoogleDrive, FaInstagram, FaVimeoV, FaYoutube } from 'react-icons/fa6'

import { Button } from '@/components/ui/button'
import { toEmbed, type EmbedKind } from '@/lib/embeds/embed'
import { cn } from '@/lib/utils'
import type { CreativeLinkDTO } from '@/server/dto'

const ICONS: Partial<Record<EmbedKind, React.ComponentType<{ className?: string }>>> = {
  youtube: FaYoutube,
  instagram: FaInstagram,
  facebook: FaFacebook,
  drive: FaGoogleDrive,
  vimeo: FaVimeoV,
}

const ASPECT = {
  video: 'aspect-video',
  vertical: 'aspect-[9/16] max-h-[560px] mx-auto',
  square: 'aspect-square',
} as const

/**
 * A creative hosted elsewhere, shown in place: a player for YouTube, Vimeo, Drive, Instagram,
 * Facebook and Loom; the file itself for direct image/video links; an "Open" card otherwise.
 * iframes are sandboxed and lazy-loaded so a page of creatives stays light.
 */
export function LinkEmbed({
  link,
  onRemove,
  removing,
  className,
}: {
  link: CreativeLinkDTO
  onRemove?: () => void
  /** Removal in progress: the remove button shows a spinner. */
  removing?: boolean
  className?: string
}) {
  const embed = toEmbed(link.url)
  const Icon = ICONS[embed.kind] ?? Link2
  const title = link.label || embed.provider

  return (
    <figure className={cn('overflow-hidden rounded-xl border border-line bg-white', className)}>
      {embed.src && embed.kind === 'image' ? (
        // External image chosen by staff; next/image would need every host allow-listed.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={embed.src}
          alt={title}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="max-h-140 w-full bg-paper object-contain"
        />
      ) : embed.src && embed.kind === 'video' ? (
        <video src={embed.src} controls preload="metadata" className="max-h-140 w-full bg-black" />
      ) : embed.src ? (
        <div className={cn('w-full bg-paper', ASPECT[embed.aspect])}>
          <iframe
            src={embed.src}
            title={title}
            loading="lazy"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
            className="size-full border-0"
          />
        </div>
      ) : (
        <a
          href={embed.href}
          target="_blank"
          rel="noreferrer noopener"
          className="flex min-h-28 flex-col items-center justify-center gap-2 bg-paper px-4 py-6 text-center text-sm text-muted-foreground hover:text-teal"
        >
          <Link2 className="size-6" aria-hidden />
          <span className="max-w-full truncate">{link.url}</span>
        </a>
      )}
      <figcaption className="flex items-center gap-2 border-t border-line px-3 py-2">
        <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-sm text-ink" title={link.url}>
          {title}
        </span>
        <Button asChild variant="ghost" size="sm" className="h-9">
          <a href={embed.href} target="_blank" rel="noreferrer noopener">
            <ExternalLink className="size-4" aria-hidden /> Open
          </a>
        </Button>
        {onRemove ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="size-9 text-muted-foreground hover:text-destructive"
            aria-label={`Remove link: ${title}`}
            onClick={onRemove}
            disabled={removing}
          >
            {removing ? (
              <LoaderCircle className="size-4 animate-spin text-mint" />
            ) : (
              <X className="size-4" />
            )}
          </Button>
        ) : null}
      </figcaption>
    </figure>
  )
}
