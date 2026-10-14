import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { firestore } from '@/lib/firebase'
import { OPEN_STATUSES, PUBLIC_STATUSES } from '@/lib/constants'
import { findPossibleMatches } from '@/lib/matching'
import { queueNotification } from './notifications'
import type { Match, Report, ReportDraft, ReportPrivateDetails, ReportStatus } from '@/lib/types'

const REPORTS = 'reports'

/**
 * Generates a never-reused, sequential report ID like "LF-2026-00481".
 * A Firestore transaction on a single counter document guarantees uniqueness,
 * even when two people submit at the same moment.
 */
export async function generateReportId(): Promise<string> {
  const db = firestore()
  const counterRef = doc(db, 'counters', 'reports')
  const next = await runTransaction(db, async (tx) => {
    const snap = await tx.get(counterRef)
    const value = snap.exists() ? (snap.data().next as number) + 1 : 1
    if (snap.exists()) tx.update(counterRef, { next: value })
    else tx.set(counterRef, { next: value })
    return value
  })
  return `LF-${new Date().getFullYear()}-${String(next).padStart(5, '0')}`
}

const CLOUDINARY_CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'c6ra42uk'
const CLOUDINARY_UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'findit_unsigned'

async function uploadReportPhoto(userId: string, reportId: string, file: File): Promise<string> {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) throw new Error('Cloudinary is not configured')
  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg']
  if (!allowedTypes.includes(file.type)) throw new Error('Only JPG and PNG images are allowed')
  if (file.size > 5 * 1024 * 1024) throw new Error('Image size exceeds 5MB')

  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET)
  formData.append('folder', 'findit/items')

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: 'POST', body: formData },
  )

  if (!response.ok) throw new Error('Cloudinary upload failed')

  const result = await response.json()
  return result.secure_url as string
}

export interface CreateReportResult {
  reportId: string
  photoUploadFailed: boolean
}

export async function createReport(userId: string, draft: ReportDraft, photo: File | null): Promise<CreateReportResult> {
  const db = firestore()
  const reportId = await generateReportId()

  // Photo is always optional. If the upload fails, the report is still submitted without it.
  let imageURL: string | null = null
  let photoUploadFailed = false
  if (photo) {
    try {
      imageURL = await uploadReportPhoto(userId, reportId, photo)
    } catch (error) {
      console.error('[photo upload failed]', error)
      photoUploadFailed = true
    }
  }

  const now = Date.now()
  const { identifyingDetails, serialNumber, ...publicFields } = draft
  const report: Report = {
    ...publicFields,
    reportId,
    userId,
    imageURL,
    // Serial numbers are private verification data, so they are never stored on the public document.
    serialNumber: null,
    status: 'PENDING',
    adminNote: null,
    createdAt: now,
    updatedAt: now,
  }
  const privateDetails: ReportPrivateDetails = { identifyingDetails, serialNumber }

  const batch = writeBatch(db)
  batch.set(doc(db, REPORTS, reportId), report)
  batch.set(doc(db, REPORTS, reportId, 'private', 'details'), privateDetails)
  queueNotification(batch, {
    userId,
    type: 'report',
    title: 'Report submitted',
    message: `Your ${draft.type} report for "${draft.itemName}" (${reportId}) is pending admin review.`,
    link: `/items/${reportId}`,
  })
  await batch.commit()

  return { reportId, photoUploadFailed }
}

export async function getReport(reportId: string): Promise<Report | null> {
  try {
    const snap = await getDoc(doc(firestore(), REPORTS, reportId))
    return snap.exists() ? (snap.data() as Report) : null
  } catch (error) {
    // Pending/rejected reports of other users are hidden by security rules — treat as not found.
    if ((error as { code?: string }).code === 'permission-denied') return null
    throw error
  }
}

/** Only the report owner and admins can read private verification details. */
export async function getReportPrivateDetails(reportId: string): Promise<ReportPrivateDetails | null> {
  try {
    const snap = await getDoc(doc(firestore(), REPORTS, reportId, 'private', 'details'))
    return snap.exists() ? (snap.data() as ReportPrivateDetails) : null
  } catch {
    return null
  }
}

const sortNewest = (reports: Report[]) => reports.sort((a, b) => b.createdAt - a.createdAt)

export async function listPublicReports(): Promise<Report[]> {
  const snap = await getDocs(query(collection(firestore(), REPORTS), where('status', 'in', PUBLIC_STATUSES)))
  return sortNewest(snap.docs.map((d) => d.data() as Report))
}

export async function listMyReports(userId: string): Promise<Report[]> {
  const snap = await getDocs(query(collection(firestore(), REPORTS), where('userId', '==', userId)))
  return sortNewest(snap.docs.map((d) => d.data() as Report))
}

export async function listAllReports(): Promise<Report[]> {
  const snap = await getDocs(collection(firestore(), REPORTS))
  return sortNewest(snap.docs.map((d) => d.data() as Report))
}

async function listOpenReportsOfType(type: Report['type']): Promise<Report[]> {
  const snap = await getDocs(
    query(collection(firestore(), REPORTS), where('type', '==', type), where('status', 'in', OPEN_STATUSES)),
  )
  return snap.docs.map((d) => d.data() as Report)
}

/** Open reports of the same type & category — used for the "Similar Reports Found" warning. */
export async function listOpenReportsForSimilarity(type: Report['type'], category: string): Promise<Report[]> {
  const snap = await getDocs(
    query(
      collection(firestore(), REPORTS),
      where('type', '==', type),
      where('category', '==', category),
      where('status', 'in', OPEN_STATUSES),
    ),
  )
  return snap.docs.map((d) => d.data() as Report)
}

/**
 * Admin approves a report: it becomes ACTIVE and the matching engine runs against open reports
 * of the opposite type. Matches are stored as SUGGESTIONS — reports are never merged.
 */
export async function approveReport(report: Report): Promise<number> {
  const db = firestore()
  const oppositeType = report.type === 'lost' ? 'found' : 'lost'
  const approved: Report = { ...report, status: 'ACTIVE' }
  const matches = findPossibleMatches(approved, await listOpenReportsOfType(oppositeType))

  const now = Date.now()
  const batch = writeBatch(db)
  batch.update(doc(db, REPORTS, report.reportId), {
    status: matches.length > 0 ? 'POSSIBLE_MATCH' : 'ACTIVE',
    adminNote: null,
    updatedAt: now,
  })
  queueNotification(batch, {
    userId: report.userId,
    type: 'report',
    title: 'Report approved',
    message: `Your report for "${report.itemName}" (${report.reportId}) has been approved and is now visible.`,
    link: `/items/${report.reportId}`,
  })

  for (const { candidate, result } of matches) {
    const lost = report.type === 'lost' ? report : candidate
    const found = report.type === 'found' ? report : candidate
    const matchId = `${lost.reportId}_${found.reportId}`
    const match: Match = {
      matchId,
      lostReportId: lost.reportId,
      foundReportId: found.reportId,
      lostUserId: lost.userId,
      foundUserId: found.userId,
      score: result.score,
      matchedFactors: result.factors,
      status: 'SUGGESTED',
      createdAt: now,
    }
    batch.set(doc(db, 'matches', matchId), match)

    if (candidate.status === 'ACTIVE' || candidate.status === 'VERIFIED') {
      batch.update(doc(db, REPORTS, candidate.reportId), { status: 'POSSIBLE_MATCH', updatedAt: now })
    }
    for (const owner of [lost, found]) {
      queueNotification(batch, {
        userId: owner.userId,
        type: 'match',
        title: 'Possible match found',
        message: `Possible match found for your ${owner.type} ${owner.itemName.toLowerCase()} (${result.score}% similarity). Ownership has not been confirmed.`,
        link: `/matches/${matchId}`,
      })
    }
  }

  await batch.commit()
  return matches.length
}

export async function rejectReport(report: Report, note: string) {
  const batch = writeBatch(firestore())
  batch.update(doc(firestore(), REPORTS, report.reportId), {
    status: 'REJECTED',
    adminNote: note || null,
    updatedAt: Date.now(),
  })
  queueNotification(batch, {
    userId: report.userId,
    type: 'report',
    title: 'Report not approved',
    message: `Your report "${report.itemName}" (${report.reportId}) was not approved.${note ? ` Note: ${note}` : ''}`,
    link: '/my-reports',
  })
  await batch.commit()
}

export async function requestReportInfo(report: Report, note: string) {
  const batch = writeBatch(firestore())
  batch.update(doc(firestore(), REPORTS, report.reportId), { adminNote: note, updatedAt: Date.now() })
  queueNotification(batch, {
    userId: report.userId,
    type: 'report',
    title: 'More information requested',
    message: `The admin needs more information about "${report.itemName}" (${report.reportId}): ${note}`,
    link: '/my-reports',
  })
  await batch.commit()
}

export function setReportStatus(reportId: string, status: ReportStatus) {
  return updateDoc(doc(firestore(), REPORTS, reportId), { status, updatedAt: Date.now() })
}
