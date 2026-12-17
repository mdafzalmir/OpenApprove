import type {
  AssetRequestStatus,
  ClientStatus,
  ContentType,
  Deliverables,
  MediaCategory,
  MetricSource,
  Platform,
  PostStatus,
  Role,
  TaskOwner,
  TaskStatus,
} from '@/lib/constants/content'
import type { UploadCollection } from '@/lib/constants/uploads'

/** View models for the staff management screens. All dates are `YYYY-MM-DD` in the app zone. */

export interface PageDTO<T> {
  items: T[]
  total: number
  page: number
  pageCount: number
}

export interface PackageOptionDTO {
  id: number
  name: string
  description: string | null
  deliverables: Deliverables
  services: string[]
}

export interface PackageDTO extends PackageOptionDTO {
  sortOrder: number
  /** Clients currently on this package (a package in use cannot be deleted). */
  clientCount: number
}

export interface ClientLoginDTO {
  userId: number
  email: string
}

export interface ClientDTO {
  id: number
  name: string
  business: string | null
  email: string | null
  phone: string | null
  status: ClientStatus
  startDate: string
  packageId: number | null
  notes: string | null
  metaPageId: string | null
  metaIgUserId: string | null
  /** e.g. `••••a1b2`; the token itself never leaves the server. */
  metaTokenHint: string | null
  login: ClientLoginDTO | null
}

/** One-time credentials. Shown once, never stored in plain text. */
export interface CredentialsDTO {
  email: string
  tempPassword: string
}

export interface ClientOnboardedDTO extends CredentialsDTO {
  clientId: number
  clientName: string
  postsCreated: number
}

export interface FileSummaryDTO {
  id: number
  filename: string | null
  url: string | null
  mimeType: string | null
  filesize: number | null
}

export interface PostDTO {
  id: number
  clientId: number | null
  title: string
  date: string
  type: ContentType
  platforms: Platform[]
  status: PostStatus
  caption: string | null
  instructions: string | null
  media: FileSummaryDTO[]
  /** Creatives hosted elsewhere (Drive, YouTube, Instagram...). */
  links: CreativeLinkDTO[]
}

export interface CreativeLinkDTO {
  /** Row id of the array item (Payload string id). */
  id: string
  url: string
  label: string | null
}

/** Smart pre-fill for a new post (steering 01). */
export interface PostDefaultsDTO {
  date: string
  type: ContentType
  platforms: Platform[]
  instructions: string
}

export interface CommentDTO {
  id: number
  postId: number | null
  postTitle: string | null
  clientId: number | null
  body: string
  authorName: string | null
  authorRole: Role | null
  createdAt: string
}

export interface AssetRequestDTO {
  id: number
  clientId: number | null
  title: string
  dueDate: string
  instructions: string | null
  status: AssetRequestStatus
  /** True: the client may send several files. False: exactly one. */
  allowMultiple: boolean
  uploads: FileSummaryDTO[]
}

export interface TaskDTO {
  id: number
  clientId: number | null
  title: string
  dueDate: string
  owner: TaskOwner
  status: TaskStatus
  completedAt: string | null
}

export interface MediaDTO extends FileSummaryDTO {
  clientId: number | null
  category: MediaCategory
  assetRequestId: number | null
  uploadedByRole: Role | null
  createdAt: string
}

export interface DocumentDTO extends FileSummaryDTO {
  clientId: number | null
  title: string
  createdAt: string
}

export interface MetricsDTO {
  id: number
  clientId: number | null
  month: string
  reach: number
  views: number
  engagement: number
  publishedCount: number
  profileVisits: number
  source: MetricSource
  syncedAt: string | null
}

export interface UserDTO {
  id: number
  name: string | null
  email: string
  role: Role
  clientId: number | null
  createdAt: string
  /** Still on a temporary password set by staff. */
  mustChangePassword: boolean
  isSelf: boolean
}

export interface ActivityDTO {
  id: number
  clientId: number | null
  message: string
  action: string
  actorRole: Role | 'system' | null
  createdAt: string
}

/** Returned by the presign endpoint: where and how the browser PUTs the file. */
export interface PresignedUploadDTO {
  target: UploadCollection
  key: string
  url: string
  /** Headers the browser must send exactly (they are part of the signature). */
  headers: Record<string, string>
  expiresIn: number
}
