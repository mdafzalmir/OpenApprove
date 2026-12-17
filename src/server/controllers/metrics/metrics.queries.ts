import 'server-only'

import { monthKey, todayYmd } from '@/lib/dates'
import type { MetricsDTO, PageDTO, PerformanceInsightsDTO } from '@/server/dto'

import { listParams, staffContainer, type RawSearchParams } from '../shared/staff'

export interface PerformanceTabDTO {
  insights: PerformanceInsightsDTO
  list: PageDTO<MetricsDTO>
  /** Pre-fill for a new row: this month (`YYYY-MM`). */
  currentMonth: string
}

/** Staff Performance tab: 12-month charts plus the editable monthly rows. */
export async function getPerformanceTab(
  clientId: number,
  raw: RawSearchParams,
): Promise<PerformanceTabDTO> {
  const container = await staffContainer('/workspace/performance')
  const { page } = listParams(raw)
  const today = todayYmd()
  const [insights, list] = await Promise.all([
    container.insights.performance(clientId, today),
    container.metrics.list({ clientId, page }),
  ])
  return { insights, list, currentMonth: monthKey(today) }
}
