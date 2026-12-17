import 'server-only'

import { ASSET_REQUEST_STATUSES, type AssetRequestStatus } from '@/lib/constants/content'
import { FILE_SECTIONS, type FileSection } from '@/lib/constants/manage'
import { defaultDateYmd } from '@/lib/dates'
import type { AssetRequestDTO, DocumentDTO, PageDTO } from '@/server/dto'

import { zOptionalEnum } from '../shared/fields'
import { listParams, param, staffContainer, type RawSearchParams } from '../shared/staff'

export interface RequestsTabDTO {
  list: PageDTO<AssetRequestDTO>
  status: AssetRequestStatus | null
  defaultDate: string
}

export interface DocumentsTabDTO {
  list: PageDTO<DocumentDTO>
  /** False when R2 is not configured: documents cannot be uploaded. */
  storageReady: boolean
}

export interface FilesTabDTO {
  section: FileSection
  /** Files the agency asked the client for (asset requests). */
  requests: RequestsTabDTO
  /** Files the agency shares with the client (documents). */
  shared: DocumentsTabDTO
}

/**
 * Staff Files tab: both directions of file exchange with one client. Search, filters and
 * paging apply to the open section; the other loads its first page so switching is instant.
 */
export async function getFilesTab(clientId: number, raw: RawSearchParams): Promise<FilesTabDTO> {
  const container = await staffContainer('/workspace/files')
  const section = zOptionalEnum(FILE_SECTIONS).parse(param(raw, 'section')) ?? 'requests'
  const { search, page } = listParams(raw)
  const own = (s: FileSection) => (s === section ? { search, page } : { page: 1 })
  const status =
    section === 'requests'
      ? (zOptionalEnum(ASSET_REQUEST_STATUSES).parse(param(raw, 'status')) ?? null)
      : null

  const [requests, documents] = await Promise.all([
    container.requests.list({ clientId, ...own('requests'), status: status ?? undefined }),
    container.assets.listDocuments({ clientId, ...own('shared') }),
  ])
  return {
    section,
    requests: { list: requests, status, defaultDate: defaultDateYmd() },
    shared: { list: documents, storageReady: container.assets.storageReady },
  }
}
