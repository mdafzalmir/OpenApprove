import { z } from 'zod'

import { MAX_DELIVERABLE_COUNT } from '@/lib/constants/content'

import { zCount, zId, zOptionalText, zText } from '../shared/fields'

/** Services are typed one per line in a textarea. */
const servicesFromLines = z.preprocess(
  (v) =>
    typeof v === 'string'
      ? v
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
      : [],
  z
    .array(z.string().max(120, 'Each service can be at most 120 characters.'))
    .max(20, 'Use at most 20 services.'),
)

const deliverable = zCount(MAX_DELIVERABLE_COUNT)

const packageFields = {
  name: zText(60, 'Name'),
  description: zOptionalText(400),
  sortOrder: zCount(999),
  reel: deliverable,
  post: deliverable,
  carousel: deliverable,
  story: deliverable,
  services: servicesFromLines,
}

/** Folds the four counts into the `deliverables` group the repository expects. */
const groupDeliverables = <
  T extends { reel: number; post: number; carousel: number; story: number },
>({
  reel,
  post,
  carousel,
  story,
  ...rest
}: T) => ({ ...rest, deliverables: { reel, post, carousel, story } })

export const packageSchema = z.object(packageFields).transform(groupDeliverables)

export const updatePackageSchema = z
  .object({ id: zId, ...packageFields })
  .transform(groupDeliverables)
