/**
 * Domain vocabularies. These lists drive Payload select fields, zod schemas and UI labels,
 * so a value is only ever defined once.
 */

/** Content types a package can include. Fixed list; counts per package are editable. */
export const CONTENT_TYPES = ['Reel', 'Post', 'Carousel', 'Story'] as const
export type ContentType = (typeof CONTENT_TYPES)[number]

/** Package deliverable keys (lower-case field names in Payload) per content type. */
export const DELIVERABLE_KEYS = {
  Reel: 'reel',
  Post: 'post',
  Carousel: 'carousel',
  Story: 'story',
} as const satisfies Record<ContentType, string>
export type DeliverableKey = (typeof DELIVERABLE_KEYS)[ContentType]
export type Deliverables = Record<DeliverableKey, number>

export const PLATFORMS = ['instagram', 'facebook'] as const
export type Platform = (typeof PLATFORMS)[number]
export const PLATFORM_LABELS: Record<Platform, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
}
/** Smart pre-fill for new content. */
export const DEFAULT_PLATFORMS: readonly Platform[] = ['instagram', 'facebook']

export const POST_STATUSES = [
  'Planned',
  'Draft',
  'In review',
  'Approved',
  'Revision requested',
  'Scheduled',
  'Published',
] as const
export type PostStatus = (typeof POST_STATUSES)[number]

/** Client-facing wording for statuses (see steering 01, copy tone). */
export const POST_STATUS_CLIENT_LABELS: Record<PostStatus, string> = {
  Planned: 'Planned',
  Draft: 'Draft',
  'In review': 'Needs your approval',
  Approved: 'Approved',
  'Revision requested': 'Changes requested',
  Scheduled: 'Scheduled',
  Published: 'Published',
}

export const CLIENT_STATUSES = ['Active', 'Onboarding', 'Paused'] as const
export type ClientStatus = (typeof CLIENT_STATUSES)[number]

export const ASSET_REQUEST_STATUSES = ['Open', 'Fulfilled'] as const
export type AssetRequestStatus = (typeof ASSET_REQUEST_STATUSES)[number]

export const TASK_STATUSES = ['To do', 'Done'] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]

export const TASK_OWNERS = ['agency', 'client'] as const
export type TaskOwner = (typeof TASK_OWNERS)[number]

export const ROLES = ['staff', 'client'] as const
export type Role = (typeof ROLES)[number]

export const MEDIA_CATEGORIES = ['client_asset', 'approval_creative'] as const
export type MediaCategory = (typeof MEDIA_CATEGORIES)[number]

export const DOCUMENT_CATEGORY = 'agency_document' as const

export const METRIC_SOURCES = ['manual', 'meta', 'demo'] as const
export type MetricSource = (typeof METRIC_SOURCES)[number]

/** Between 1 and 5 packages may exist (steering 01, white-label). */
export const PACKAGE_LIMITS = { min: 1, max: 5 } as const

/** Upper bound for a single deliverable count per month. */
export const MAX_DELIVERABLE_COUNT = 60

/** Length (days) of the default seeded calendar and of a delivery cycle. */
export const CYCLE_DAYS = 30

/** Default packages created by the seeder. Names and numbers are editable in /admin. */
export const DEFAULT_PACKAGES: ReadonlyArray<{
  name: string
  description: string
  deliverables: Deliverables
  services: string[]
}> = [
  {
    name: 'Foundation',
    description: 'A steady presence for growing brands.',
    deliverables: { reel: 2, post: 4, carousel: 2, story: 0 },
    services: ['Content calendar', 'Caption writing', 'Basic hashtag research'],
  },
  {
    name: 'Elevate',
    description: 'More video and daily stories to grow reach.',
    deliverables: { reel: 4, post: 5, carousel: 3, story: 8 },
    services: ['Everything in Foundation', 'Story design', 'Monthly content shoot plan'],
  },
  {
    name: 'Scale',
    description: 'High-volume content with reporting.',
    deliverables: { reel: 8, post: 8, carousel: 4, story: 12 },
    services: ['Everything in Elevate', 'Monthly performance report', 'Priority turnaround'],
  },
]
