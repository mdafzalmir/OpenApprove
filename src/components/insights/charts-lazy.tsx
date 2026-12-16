'use client'

import dynamic from 'next/dynamic'

/** Chart placeholder with the shimmer used for loading lists (steering 02). */
function ChartSkeleton({ height }: { height: number }) {
  return <div className="skeleton w-full" style={{ height }} aria-hidden />
}

/**
 * Charts load on demand (client only, after the page is visible). The numbers around them are
 * server-rendered, so the page is readable before the chart library arrives.
 */
export const TrendChart = dynamic(() => import('./charts').then((m) => m.TrendChart), {
  ssr: false,
  loading: () => <ChartSkeleton height={256} />,
})

export const MonthBars = dynamic(() => import('./charts').then((m) => m.MonthBars), {
  ssr: false,
  loading: () => <ChartSkeleton height={224} />,
})

export const ClientBars = dynamic(() => import('./charts').then((m) => m.ClientBars), {
  ssr: false,
  loading: () => <ChartSkeleton height={200} />,
})

export const Donut = dynamic(() => import('./charts').then((m) => m.Donut), {
  ssr: false,
  loading: () => <ChartSkeleton height={208} />,
})
