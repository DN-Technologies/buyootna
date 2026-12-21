'use client'

import React from 'react'
import StatCard, { StatCardProps } from '@/components/StatCard'

export interface MetricItem extends StatCardProps {
  id: string
}

interface MetricsGridProps {
  metrics: MetricItem[]
}

export default function MetricsGrid({ metrics }: MetricsGridProps) {
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full"
      dir="rtl"
    >
      {metrics.map((metric) => (
        <StatCard
          key={metric.id}
          title={metric.title}
          count={metric.count}
          change={metric.change}
          trend={metric.trend}
          variant={metric.variant}
          info={metric.info}
        />
      ))}
    </div>
  )
}
