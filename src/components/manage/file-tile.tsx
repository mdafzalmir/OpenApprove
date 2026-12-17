'use client'

import { Download, FileText, Film, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { formatBytes } from '@/lib/constants/uploads'
import type { FileSummaryDTO } from '@/server/dto'

/**
 * Preview tile for an uploaded file: image thumbnail, video/file icon, open/download link,
 * and an optional remove button (the caller confirms, because removing deletes the file).
 */
export function FileTile({
  file,
  onRemove,
  removeLabel = 'Remove file',
}: {
  file: FileSummaryDTO
  onRemove?: () => void
  removeLabel?: string
}) {
  const isImage = file.mimeType?.startsWith('image/') ?? false
  const isVideo = file.mimeType?.startsWith('video/') ?? false
  const name = file.filename ?? 'File'

  return (
    <div className="group relative overflow-hidden rounded-xl border border-line bg-paper">
      <a
        href={file.url ?? undefined}
        target="_blank"
        rel="noreferrer"
        className="flex aspect-square items-center justify-center text-muted-foreground"
        aria-label={`Open ${name}`}
      >
        {isImage && file.url ? (
          // Public R2 URLs; next/image adds nothing here (images are unoptimized by config).
          // eslint-disable-next-line @next/next/no-img-element
          <img src={file.url} alt="" loading="lazy" className="size-full object-cover" />
        ) : isVideo ? (
          <Film className="size-8" aria-hidden />
        ) : (
          <FileText className="size-8" aria-hidden />
        )}
      </a>
      <div className="flex items-center gap-1 border-t border-line bg-white px-2 py-1.5">
        <span className="min-w-0 flex-1 truncate text-xs" title={name}>
          {name}
        </span>
        {file.filesize ? (
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {formatBytes(file.filesize)}
          </span>
        ) : null}
        {file.url ? (
          <a
            href={file.url}
            download
            className="flex size-7 items-center justify-center rounded-md hover:bg-accent"
            aria-label={`Download ${name}`}
          >
            <Download className="size-3.5" aria-hidden />
          </a>
        ) : null}
      </div>
      {onRemove ? (
        <Button
          type="button"
          size="icon-sm"
          variant="secondary"
          onClick={onRemove}
          aria-label={`${removeLabel}: ${name}`}
          className="absolute top-1.5 right-1.5 size-8 rounded-full bg-white/90 shadow-sm hover:bg-white"
        >
          <X className="size-4" />
        </Button>
      ) : null}
    </div>
  )
}
