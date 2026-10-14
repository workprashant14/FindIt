import Link from 'next/link'
import Image from 'next/image'
import { format, parseISO } from 'date-fns'
import { CalendarIcon, ImageOffIcon, MapPinIcon } from 'lucide-react'
import { ReportStatusBadge, ReportTypeBadge } from '@/components/status-badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Report } from '@/lib/types'

export function formatReportDate(date: string) {
  try {
    return format(parseISO(date), 'd MMM yyyy')
  } catch {
    return date
  }
}

export function ReportCard({ report, showStatus = false }: { report: Report; showStatus?: boolean }) {
  return (
    <Link
      href={`/items/${report.reportId}`}
      className="group rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <Card className="h-full gap-0 overflow-hidden py-0 transition-shadow group-hover:shadow-md">
        <div className="relative aspect-[4/3] bg-muted">
          {report.imageURL ? (
            <Image
              src={report.imageURL}
              alt={report.itemName}
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover"
              unoptimized
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
              <ImageOffIcon className="size-6" aria-hidden="true" />
              <span className="text-xs">No photo</span>
            </div>
          )}
          <div className="absolute top-3 left-3 flex gap-1.5">
            <ReportTypeBadge type={report.type} />
          </div>
        </div>
        <CardHeader className="gap-1 pt-4">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="line-clamp-1 text-base">{report.itemName}</CardTitle>
            {showStatus && <ReportStatusBadge status={report.status} className="shrink-0" />}
          </div>
          <CardDescription>
            {report.category}
            {report.color ? ` · ${report.color}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-1.5 pt-3 pb-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-2">
            <MapPinIcon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {report.location}
              {report.specificArea ? ` — ${report.specificArea}` : ''}
            </span>
          </span>
          <span className="flex items-center gap-2">
            <CalendarIcon className="size-3.5 shrink-0" aria-hidden="true" />
            {formatReportDate(report.date)}
          </span>
          <span className="font-mono text-xs">{report.reportId}</span>
        </CardContent>
      </Card>
    </Link>
  )
}
