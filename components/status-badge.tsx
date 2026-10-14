import { Badge } from '@/components/ui/badge'
import { CLAIM_STATUS_LABELS, REPORT_STATUS_LABELS } from '@/lib/constants'
import { matchLevelLabel } from '@/lib/matching'
import type { ClaimStatus, MatchLevel, ReportStatus, ReportType } from '@/lib/types'
import { cn } from '@/lib/utils'

const TONE = {
  neutral: 'bg-muted text-muted-foreground',
  info: 'bg-secondary text-secondary-foreground',
  primary: 'bg-primary/10 text-primary',
  success: 'bg-success/12 text-success',
  warning: 'bg-warning/20 text-warning-foreground',
  danger: 'bg-lost/10 text-lost',
} as const

const REPORT_TONE: Record<ReportStatus, keyof typeof TONE> = {
  PENDING: 'warning',
  VERIFIED: 'info',
  ACTIVE: 'info',
  POSSIBLE_MATCH: 'primary',
  CLAIMED: 'warning',
  RESOLVED: 'success',
  REJECTED: 'danger',
}

const CLAIM_TONE: Record<ClaimStatus, keyof typeof TONE> = {
  UNDER_REVIEW: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  MORE_INFO_REQUIRED: 'primary',
}

export function ReportStatusBadge({ status, className }: { status: ReportStatus; className?: string }) {
  return <Badge className={cn(TONE[REPORT_TONE[status]], className)}>{REPORT_STATUS_LABELS[status]}</Badge>
}

export function ClaimStatusBadge({ status, className }: { status: ClaimStatus; className?: string }) {
  return <Badge className={cn(TONE[CLAIM_TONE[status]], className)}>{CLAIM_STATUS_LABELS[status]}</Badge>
}

export function ReportTypeBadge({ type, className }: { type: ReportType; className?: string }) {
  return (
    <Badge className={cn(type === 'lost' ? 'bg-lost text-lost-foreground' : 'bg-success text-success-foreground', className)}>
      {type === 'lost' ? 'Lost' : 'Found'}
    </Badge>
  )
}

export function MatchLevelBadge({ level, score, className }: { level: MatchLevel; score: number; className?: string }) {
  const tone = level === 'HIGH' ? TONE.success : level === 'POSSIBLE' ? TONE.primary : TONE.neutral
  return (
    <Badge className={cn(tone, className)}>
      {score}% · {matchLevelLabel(level)}
    </Badge>
  )
}
