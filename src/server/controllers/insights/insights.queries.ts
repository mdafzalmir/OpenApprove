import 'server-only'

import { todayYmd } from '@/lib/dates'
import type { OverviewDTO } from '@/server/dto'

import { staffContainer } from '../shared/staff'

/** Staff Overview tab: all clients (`clientId` null) or one client. */
export async function getOverviewTab(clientId: number | null): Promise<OverviewDTO> {
  const container = await staffContainer('/workspace/overview')
  return container.insights.overview(clientId, todayYmd())
}
