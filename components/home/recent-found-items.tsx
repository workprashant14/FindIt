'use client'

import { PackageSearchIcon } from 'lucide-react'
import { ReportCard } from '@/components/reports/report-card'
import { ReportGridSkeleton } from '@/components/reports/report-grid-skeleton'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { isFirebaseConfigured } from '@/lib/firebase'
import { usePublicReports } from '@/lib/hooks'

export function RecentFoundItems() {
  const { data, isLoading, error } = usePublicReports()
  const items = (data ?? []).filter((r) => r.type === 'found' && r.status !== 'RESOLVED').slice(0, 6)

  if (isLoading) return <ReportGridSkeleton count={3} />

  if (!isFirebaseConfigured || error || items.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <PackageSearchIcon />
          </EmptyMedia>
          <EmptyTitle>No found items yet</EmptyTitle>
          <EmptyDescription>
            {error ? 'We couldn’t load items right now. Please try again shortly.' : 'Verified found items will appear here.'}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((report) => (
        <ReportCard key={report.reportId} report={report} />
      ))}
    </div>
  )
}
