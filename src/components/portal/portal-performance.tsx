'use client'

import { ChartColumn, Eye, MousePointerClick, UserRoundSearch, Users } from 'lucide-react'

import { MonthBars, TrendChart } from '@/components/insights/charts-lazy'
import { Kpi, Panel } from '@/components/insights/kpi'
import { ListPanel } from '@/components/manage/list-panel'
import { RecordList } from '@/components/manage/record-list'
import { formatMonth } from '@/lib/dates'
import { METRIC_KEYS, type MonthPoint } from '@/lib/insights/aggregate'
import type { PerformanceInsightsDTO } from '@/server/dto'

const fmt = new Intl.NumberFormat('en-IN')

const COLUMNS = [
  { key: 'reach', label: 'Reach' },
  { key: 'views', label: 'Views' },
  { key: 'engagement', label: 'Interactions' },
  { key: 'profileVisits', label: 'Profile visits' },
  { key: 'publishedCount', label: 'Published' },
] as const

/**
 * Client Performance (read-only, R12.6), laid out like the staff Performance tab: the latest
 * month as numbers, the 12-month charts, then every recorded month in a list.
 */
export function PortalPerformance({ data }: { data: PerformanceInsightsDTO }) {
  const latest = data.latest
  const months = [...data.trend].reverse().filter((m) => METRIC_KEYS.some((k) => m[k] > 0))

  return (
    <div className="grid gap-4">
      {latest ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi
              icon={Users}
              label="Reach"
              value={latest.values.reach}
              change={latest.change.reach}
              note={`People who saw you · ${formatMonth(latest.month)}`}
            />
            <Kpi
              icon={Eye}
              label="Views"
              value={latest.values.views}
              change={latest.change.views}
              note={`Times seen · ${formatMonth(latest.month)}`}
            />
            <Kpi
              icon={MousePointerClick}
              label="Interactions"
              value={latest.values.engagement}
              change={latest.change.engagement}
              note={`Likes, comments, shares · ${formatMonth(latest.month)}`}
            />
            <Kpi
              icon={UserRoundSearch}
              label="Profile visits"
              value={latest.values.profileVisits}
              change={latest.change.profileVisits}
              note={formatMonth(latest.month)}
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title="Reach and views" description="Last 12 months" className="lg:col-span-2">
              <TrendChart data={data.trend} metrics={['reach', 'views']} />
            </Panel>
            <Panel title="Interactions" description="Last 6 months">
              <MonthBars data={data.trend.slice(-6)} metrics={['engagement']} />
            </Panel>
          </div>
          <Panel title="Posts published" description="Per month, as recorded">
            <MonthBars data={data.trend} metrics={['publishedCount']} />
          </Panel>
        </>
      ) : null}

      <ListPanel title="Monthly numbers" count={months.length}>
        <RecordList<MonthPoint>
          bare
          rows={months}
          rowKey={(m) => m.month}
          columns={[
            {
              key: 'month',
              header: 'Month',
              cell: (m) => <span className="font-medium text-ink">{formatMonth(m.month)}</span>,
            },
            ...COLUMNS.map((col) => ({
              key: col.key,
              header: col.label,
              cell: (m: MonthPoint) => (
                <span className="tabular-nums">{fmt.format(m[col.key])}</span>
              ),
              className: 'text-right',
            })),
          ]}
          empty={{
            icon: ChartColumn,
            title: 'No numbers yet',
            description:
              'Reach, views and interactions appear here once your first month is recorded.',
          }}
        />
      </ListPanel>
    </div>
  )
}
