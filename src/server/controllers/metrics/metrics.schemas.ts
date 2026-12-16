import { z } from 'zod'

import { zCount, zId, zMonth, zPickedId } from '../shared/fields'

/** Large but finite: Meta numbers fit easily. */
const metric = zCount(2_000_000_000)

const metricsFields = {
  clientId: zPickedId('Choose a client.'),
  month: zMonth,
  reach: metric,
  views: metric,
  engagement: metric,
  publishedCount: zCount(10_000),
  profileVisits: metric,
}

export const metricsSchema = z.object(metricsFields)
export const updateMetricsSchema = z.object({ id: zId, ...metricsFields })
