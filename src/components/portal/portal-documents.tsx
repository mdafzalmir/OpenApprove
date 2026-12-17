'use client'

import { Download, FileImage, FileSpreadsheet, FileText, SearchX } from 'lucide-react'

import { EmptyState } from '@/components/common/empty-state'
import { Timestamp } from '@/components/manage/bits'
import { ListPanel } from '@/components/manage/list-panel'
import { ListToolbar, Pager } from '@/components/manage/list-toolbar'
import { Button } from '@/components/ui/button'
import { formatBytes } from '@/lib/constants/uploads'
import type { PortalDocumentsDTO } from '@/server/controllers/portal/portal.queries'
import type { DocumentDTO } from '@/server/dto'

function iconFor(doc: DocumentDTO) {
  const type = doc.mimeType ?? ''
  if (type.startsWith('image/')) return FileImage
  if (type.includes('sheet') || type.includes('excel') || type === 'text/csv')
    return FileSpreadsheet
  return FileText
}

/** Client Documents: reports, plans and contracts from the team, ready to open or download. */
export function PortalDocuments({ data }: { data: PortalDocumentsDTO }) {
  const { list, searching } = data
  const nothingShared = list.total === 0 && !searching

  return (
    <div>
      {nothingShared ? (
        <ListPanel title="Documents" count={0}>
          <EmptyState
            icon={FileText}
            title="No documents yet"
            description="Contracts, monthly reports and strategy files appear here, ready to download."
            className="rounded-none border-0 bg-transparent py-12"
          />
        </ListPanel>
      ) : (
        <ListPanel
          title="Documents"
          count={list.total}
          toolbar={
            <ListToolbar
              searchPlaceholder="Search documents"
              total={list.total}
              showCount={false}
              className="mb-0"
            />
          }
          footer={
            list.pageCount > 1 ? (
              <Pager page={list.page} pageCount={list.pageCount} className="mt-0" />
            ) : undefined
          }
        >
          {list.items.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No matching documents"
              description="Try a different word, or clear the search to see everything."
              className="rounded-none border-0 bg-transparent py-12"
            />
          ) : (
            <ul className="divide-y divide-line">
              {list.items.map((d) => {
                const Icon = iconFor(d)
                return (
                  <li key={d.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ice/60 text-teal">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <span className="truncate font-medium text-ink">{d.title}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        Added <Timestamp iso={d.createdAt} />
                        {d.filesize ? ` · ${formatBytes(d.filesize)}` : ''}
                      </span>
                    </span>
                    {d.url ? (
                      <Button
                        asChild
                        variant="outline"
                        className="press h-11 shrink-0 rounded-xl bg-white"
                      >
                        <a href={d.url} download aria-label={`Download ${d.title}`}>
                          <Download className="size-4" aria-hidden />
                          <span className="hidden sm:inline">Download</span>
                        </a>
                      </Button>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}
        </ListPanel>
      )}
    </div>
  )
}
