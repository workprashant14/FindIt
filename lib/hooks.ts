'use client'

import useSWR from 'swr'
import { isFirebaseConfigured } from '@/lib/firebase'
import { useAuth } from '@/components/providers/auth-provider'
import { listAllReports, listMyReports, listPublicReports, getReport, getReportPrivateDetails } from '@/lib/services/reports'
import { listAllMatches, listMyMatches, getMatch } from '@/lib/services/matches'
import { listAllClaims, listMyClaims } from '@/lib/services/claims'
import { listMyNotifications } from '@/lib/services/notifications'
import { listUsers } from '@/lib/services/users'

const enabled = isFirebaseConfigured

export function usePublicReports() {
  return useSWR(enabled ? 'reports:public' : null, listPublicReports)
}

export function useReport(reportId: string) {
  const { user, loading } = useAuth()
  return useSWR(enabled && !loading ? ['report', reportId, user?.uid ?? 'anon'] : null, () => getReport(reportId))
}

export function useReportPrivateDetails(reportId: string, canView: boolean) {
  return useSWR(enabled && canView ? ['report-private', reportId] : null, () => getReportPrivateDetails(reportId))
}

export function useMyReports() {
  const { user } = useAuth()
  return useSWR(enabled && user ? ['reports:mine', user.uid] : null, () => listMyReports(user!.uid))
}

export function useMyMatches() {
  const { user } = useAuth()
  return useSWR(enabled && user ? ['matches:mine', user.uid] : null, () => listMyMatches(user!.uid))
}

export function useMatch(matchId: string) {
  const { user } = useAuth()
  return useSWR(enabled && user ? ['match', matchId] : null, () => getMatch(matchId))
}

export function useMyClaims() {
  const { user } = useAuth()
  return useSWR(enabled && user ? ['claims:mine', user.uid] : null, () => listMyClaims(user!.uid))
}

export function useNotifications() {
  const { user } = useAuth()
  return useSWR(enabled && user ? ['notifications', user.uid] : null, () => listMyNotifications(user!.uid), {
    refreshInterval: 30_000,
  })
}

export function useAdminReports() {
  const { isAdmin } = useAuth()
  return useSWR(enabled && isAdmin ? 'admin:reports' : null, listAllReports)
}

export function useAdminClaims() {
  const { isAdmin } = useAuth()
  return useSWR(enabled && isAdmin ? 'admin:claims' : null, listAllClaims)
}

export function useAdminMatches() {
  const { isAdmin } = useAuth()
  return useSWR(enabled && isAdmin ? 'admin:matches' : null, listAllMatches)
}

export function useAdminUsers() {
  const { isAdmin } = useAuth()
  return useSWR(enabled && isAdmin ? 'admin:users' : null, listUsers)
}
