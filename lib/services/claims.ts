
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  writeBatch,
} from 'firebase/firestore'
import { firestore } from '@/lib/firebase'
import { OPEN_STATUSES } from '@/lib/constants'
import { queueNotification } from './notifications'
import type { Claim, Match, Report } from '@/lib/types'

export function formatClaimId(claimId: string) {
  return `CL-${claimId.slice(0, 8).toUpperCase()}`
}

export async function listMyClaims(userId: string): Promise<Claim[]> {
  const snap = await getDocs(
    query(collection(firestore(), 'claims'), where('claimantId', '==', userId)),
  )
  return snap.docs
    .map((d) => d.data() as Claim)
    .sort((a, b) => b.createdAt - a.createdAt)
}

export async function listAllClaims(): Promise<Claim[]> {
  const snap = await getDocs(collection(firestore(), 'claims'))
  return snap.docs
    .map((d) => d.data() as Claim)
    .sort((a, b) => b.createdAt - a.createdAt)
}

export interface CreateClaimInput {
  report: Report
  claimantId: string
  claimantName: string
  explanation: string
  verificationAnswer: string | null
  linkedLostReportId: string | null
}

export class DuplicateClaimError extends Error {
  constructor() {
    super('You have already submitted a claim for this item.')
  }
}

export async function createClaim(input: CreateClaimInput): Promise<string> {
  const db = firestore()

  if (input.report.type !== 'found') {
    throw new Error('Claims can only be submitted for found items.')
  }

  if (input.report.userId === input.claimantId) {
    throw new Error('You cannot claim your own found report.')
  }

  if (!OPEN_STATUSES.includes(input.report.status)) {
    throw new Error('This item is no longer available for claims.')
  }

  if (input.explanation.trim().length < 10) {
    throw new Error('Please provide at least 10 characters explaining your claim.')
  }

  // Validate the optional Lost report before saving its ID.
  if (input.linkedLostReportId) {
    const lostSnap = await getDoc(
      doc(db, 'reports', input.linkedLostReportId),
    )

    if (!lostSnap.exists()) {
      throw new Error('The selected Lost report could not be found.')
    }

    const lostReport = lostSnap.data() as Report

    if (lostReport.type !== 'lost' || lostReport.userId !== input.claimantId) {
      throw new Error('You can only link your own Lost report.')
    }

    if (!OPEN_STATUSES.includes(lostReport.status)) {
      throw new Error('The selected Lost report is no longer open.')
    }
  }

  const existing = await getDocs(
    query(
      collection(db, 'claims'),
      where('claimantId', '==', input.claimantId),
      where('reportId', '==', input.report.reportId),
    ),
  )

  if (
    existing.docs.some(
      (d) => (d.data() as Claim).status !== 'REJECTED',
    )
  ) {
    throw new DuplicateClaimError()
  }

  const ref = doc(collection(db, 'claims'))
  const now = Date.now()

  const claim: Claim = {
    claimId: ref.id,
    reportId: input.report.reportId,
    reportItemName: input.report.itemName,
    reportOwnerId: input.report.userId,
    linkedLostReportId: input.linkedLostReportId,
    claimantId: input.claimantId,
    claimantName: input.claimantName,
    explanation: input.explanation.trim(),
    verificationAnswer: input.verificationAnswer?.trim() || null,
    status: 'UNDER_REVIEW',
    adminNote: null,
    createdAt: now,
    updatedAt: now,
  }

  const batch = writeBatch(db)
  batch.set(ref, claim)

  if (
    input.report.status !== 'CLAIMED' &&
    OPEN_STATUSES.includes(input.report.status)
  ) {
    batch.update(doc(db, 'reports', input.report.reportId), {
      status: 'CLAIMED',
      updatedAt: now,
    })
  }

  queueNotification(batch, {
    userId: input.claimantId,
    type: 'claim',
    title: 'Claim under review',
    message: `Your claim for "${input.report.itemName}" (${formatClaimId(ref.id)}) is under review by the admin.`,
    link: '/my-claims',
  })

  await batch.commit()
  return ref.id
}

/** Claimant answers a "More Information Required" request. */
export async function respondToClaim(claim: Claim, answer: string) {
  const batch = writeBatch(firestore())

  batch.update(doc(firestore(), 'claims', claim.claimId), {
    verificationAnswer: [
      claim.verificationAnswer,
      answer.trim(),
    ].filter(Boolean).join('\n\n— Additional info —\n'),
    status: 'UNDER_REVIEW',
    updatedAt: Date.now(),
  })

  await batch.commit()
}

/**
 * Admin approves a verified claim.
 * The Found report is resolved, and the claimant's linked Lost report
 * is resolved only if it still belongs to that claimant and is a Lost report.
 */
export async function approveClaim(claim: Claim, note: string) {
  const db = firestore()
  const now = Date.now()

  const foundRef = doc(db, 'reports', claim.reportId)
  const foundSnap = await getDoc(foundRef)

  if (!foundSnap.exists()) {
    throw new Error('The Found report no longer exists.')
  }

  const foundReport = foundSnap.data() as Report

  if (foundReport.type !== 'found') {
    throw new Error('This claim is not linked to a Found report.')
  }

  let validLostReportId: string | null = null

  // Prefer the Lost report explicitly saved with the claim.
  if (claim.linkedLostReportId) {
    const lostSnap = await getDoc(
      doc(db, 'reports', claim.linkedLostReportId),
    )

    if (lostSnap.exists()) {
      const lostReport = lostSnap.data() as Report

      if (
        lostReport.type === 'lost' &&
        lostReport.userId === claim.claimantId
      ) {
        validLostReportId = lostReport.reportId
      }
    }
  }

  // Legacy claims may not have linkedLostReportId.
  // Recover the link only when the match IDs and ownership agree.
  if (!validLostReportId) {
    const matchesSnap = await getDocs(
      query(
        collection(db, 'matches'),
        where('foundReportId', '==', claim.reportId),
        where('lostUserId', '==', claim.claimantId),
      ),
    )

    const verifiedCandidates: string[] = []

    for (const matchDoc of matchesSnap.docs) {
      const match = matchDoc.data() as Match

      if (
        match.foundReportId !== claim.reportId ||
        match.lostUserId !== claim.claimantId
      ) {
        continue
      }

      const lostSnap = await getDoc(
        doc(db, 'reports', match.lostReportId),
      )

      if (!lostSnap.exists()) continue

      const lostReport = lostSnap.data() as Report

      if (
        lostReport.type === 'lost' &&
        lostReport.userId === claim.claimantId &&
        lostReport.reportId === match.lostReportId
      ) {
        verifiedCandidates.push(lostReport.reportId)
      }
    }

    // Never resolve a Lost report if the match is ambiguous.
    const uniqueCandidates = [...new Set(verifiedCandidates)]

    if (uniqueCandidates.length === 1) {
      validLostReportId = uniqueCandidates[0]
    }
  }

  const others = await getDocs(
    query(
      collection(db, 'claims'),
      where('reportId', '==', claim.reportId),
    ),
  )

  const batch = writeBatch(db)

  batch.update(doc(db, 'claims', claim.claimId), {
    status: 'APPROVED',
    adminNote: note || null,
    updatedAt: now,
  })

  batch.update(foundRef, {
    status: 'RESOLVED',
    updatedAt: now,
  })

  if (validLostReportId) {
    batch.update(doc(db, 'reports', validLostReportId), {
      status: 'RESOLVED',
      updatedAt: now,
    })
  }

  for (const other of others.docs) {
    const data = other.data() as Claim

    if (
      data.claimId === claim.claimId ||
      data.status === 'REJECTED' ||
      data.status === 'APPROVED'
    ) {
      continue
    }

    batch.update(other.ref, {
      status: 'REJECTED',
      adminNote: 'This item has been returned to its verified owner.',
      updatedAt: now,
    })

    queueNotification(batch, {
      userId: data.claimantId,
      type: 'claim',
      title: 'Claim closed',
      message: `"${data.reportItemName}" has been returned to its verified owner, so your claim was closed.`,
      link: '/my-claims',
    })
  }

  queueNotification(batch, {
    userId: claim.claimantId,
    type: 'claim',
    title: 'Claim approved',
    message: `Your claim for "${claim.reportItemName}" has been approved.${note ? ` ${note}` : ' Please collect it from the Lost & Found desk.'}`,
    link: '/my-claims',
  })

  queueNotification(batch, {
    userId: claim.reportOwnerId,
    type: 'report',
    title: 'Item marked as resolved',
    message: `"${claim.reportItemName}" (${claim.reportId}) has been returned to its verified owner. Thank you for helping!`,
    link: `/items/${claim.reportId}`,
  })

  await batch.commit()
}

export async function rejectClaim(claim: Claim, note: string) {
  const db = firestore()

  const others = await getDocs(
    query(collection(db, 'claims'), where('reportId', '==', claim.reportId)),
  )

  const stillOpen = others.docs.some((d) => {
    const c = d.data() as Claim

    return (
      c.claimId !== claim.claimId &&
      (c.status === 'UNDER_REVIEW' || c.status === 'MORE_INFO_REQUIRED')
    )
  })

  const batch = writeBatch(db)
  const now = Date.now()

  batch.update(doc(db, 'claims', claim.claimId), {
    status: 'REJECTED',
    adminNote: note || null,
    updatedAt: now,
  })

  if (!stillOpen) {
    batch.update(doc(db, 'reports', claim.reportId), {
      status: 'ACTIVE',
      updatedAt: now,
    })
  }

  queueNotification(batch, {
    userId: claim.claimantId,
    type: 'claim',
    title: 'Claim not approved',
    message: `Your claim for "${claim.reportItemName}" could not be verified.${note ? ` Note: ${note}` : ''}`,
    link: '/my-claims',
  })

  await batch.commit()
}

export async function requestClaimInfo(claim: Claim, note: string) {
  const batch = writeBatch(firestore())

  batch.update(doc(firestore(), 'claims', claim.claimId), {
    status: 'MORE_INFO_REQUIRED',
    adminNote: note,
    updatedAt: Date.now(),
  })

  queueNotification(batch, {
    userId: claim.claimantId,
    type: 'claim',
    title: 'More information required',
    message: `The admin needs more information to verify your claim for "${claim.reportItemName}": ${note}`,
    link: '/my-claims',
  })

  await batch.commit()
}
