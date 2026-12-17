'use client'

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from 'recharts'

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import type { MetricKey, MonthPoint } from '@/lib/insights/aggregate'

/**
 * Recharts charts (shadcn `chart` wrapper). Imported only through `charts-lazy.tsx`, so the
 * chart library downloads only on tabs that show charts.
 */

const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 })
const shortMonth = (key: string) => {
  const [y, m] = key.split('-').map(Number) as [number, number]
  return new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  )
}

const METRIC_CONFIG = {
  reach: { label: 'Reach', color: 'var(--chart-1)' },
  views: { label: 'Views', color: 'var(--chart-2)' },
  engagement: { label: 'Engagement', color: 'var(--chart-4)' },
  profileVisits: { label: 'Profile visits', color: 'var(--chart-3)' },
  publishedCount: { label: 'Published', color: 'var(--chart-1)' },
} satisfies ChartConfig

/** Stacked-free area chart of chosen metrics per month. */
export function TrendChart({ data, metrics }: { data: MonthPoint[]; metrics: MetricKey[] }) {
  const config = Object.fromEntries(metrics.map((m) => [m, METRIC_CONFIG[m]])) satisfies ChartConfig
  return (
    <ChartContainer config={config} className="aspect-auto h-64 w-full">
      <AreaChart data={data} margin={{ left: 4, right: 8, top: 8 }}>
        <defs>
          {metrics.map((m) => (
            <linearGradient key={m} id={`fill-${m}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={`var(--color-${m})`} stopOpacity={0.35} />
              <stop offset="95%" stopColor={`var(--color-${m})`} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={shortMonth}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={44}
          tickFormatter={(v: number) => compact.format(v)}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent labelFormatter={(v) => shortMonth(String(v))} />}
        />
        {metrics.map((m) => (
          <Area
            key={m}
            dataKey={m}
            type="monotone"
            stroke={`var(--color-${m})`}
            strokeWidth={2}
            fill={`url(#fill-${m})`}
            isAnimationActive={false}
          />
        ))}
        <ChartLegend content={<ChartLegendContent />} />
      </AreaChart>
    </ChartContainer>
  )
}

/** Grouped bars of chosen metrics per month. */
export function MonthBars({ data, metrics }: { data: MonthPoint[]; metrics: MetricKey[] }) {
  const config = Object.fromEntries(metrics.map((m) => [m, METRIC_CONFIG[m]])) satisfies ChartConfig
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <BarChart data={data} margin={{ left: 4, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={shortMonth}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={40}
          tickFormatter={(v: number) => compact.format(v)}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent labelFormatter={(v) => shortMonth(String(v))} />}
        />
        {metrics.map((m) => (
          <Bar
            key={m}
            dataKey={m}
            fill={`var(--color-${m})`}
            radius={[6, 6, 0, 0]}
            isAnimationActive={false}
          />
        ))}
        {metrics.length > 1 ? <ChartLegend content={<ChartLegendContent />} /> : null}
      </BarChart>
    </ChartContainer>
  )
}

export interface ClientBarRow {
  name: string
  planned: number
  published: number
}

/** Horizontal bars: content planned vs published this month, one row per client. */
export function ClientBars({ data }: { data: ClientBarRow[] }) {
  const config = {
    planned: { label: 'Planned', color: 'var(--chart-3)' },
    published: { label: 'Published', color: 'var(--chart-1)' },
  } satisfies ChartConfig
  return (
    <ChartContainer
      config={config}
      className="aspect-auto w-full"
      style={{ height: Math.max(160, data.length * 44 + 40) }}
    >
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 12 }} barGap={2}>
        <CartesianGrid horizontal={false} />
        <XAxis type="number" tickLine={false} axisLine={false} allowDecimals={false} />
        <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={110} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <Bar
          dataKey="planned"
          fill="var(--color-planned)"
          radius={4}
          barSize={12}
          isAnimationActive={false}
        />
        <Bar
          dataKey="published"
          fill="var(--color-published)"
          radius={4}
          barSize={12}
          isAnimationActive={false}
        />
        <ChartLegend content={<ChartLegendContent />} />
      </BarChart>
    </ChartContainer>
  )
}

export interface Slice {
  key: string
  label: string
  value: number
  color: string
}

/** Donut of a breakdown (e.g. posts per status), with the total in the middle. */
export function Donut({ data, centerLabel }: { data: Slice[]; centerLabel: string }) {
  const visible = data.filter((d) => d.value > 0)
  const total = visible.reduce((sum, d) => sum + d.value, 0)
  const config = Object.fromEntries(
    data.map((d) => [d.key, { label: d.label, color: d.color }]),
  ) satisfies ChartConfig
  return (
    <div className="relative">
      <ChartContainer config={config} className="mx-auto aspect-square h-52">
        <PieChart>
          <ChartTooltip content={<ChartTooltipContent nameKey="key" hideLabel />} />
          <Pie
            data={visible}
            dataKey="value"
            nameKey="key"
            innerRadius={58}
            outerRadius={84}
            strokeWidth={2}
            isAnimationActive={false}
          >
            {visible.map((d) => (
              <Cell key={d.key} fill={d.color} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-3xl text-teal tabular-nums">{total}</span>
        <span className="text-xs text-muted-foreground">{centerLabel}</span>
      </div>
    </div>
  )
}
