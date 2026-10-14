export type UserRole = 'student' | 'admin'

export interface UserProfile {
  userId: string
  name: string
  email: string
  role: UserRole
  department: string | null
  course: string | null
  year: string | null
  photoURL: string | null
  createdAt: number
}

export type ReportType = 'lost' | 'found'

export type ReportStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'ACTIVE'
  | 'POSSIBLE_MATCH'
  | 'CLAIMED'
  | 'RESOLVED'
  | 'REJECTED'

/** Public report document. Private verification details live in reports/{id}/private/details. */
export interface Report {
  reportId: string
  userId: string
  type: ReportType
  itemName: string
  category: string
  color: string | null
  size: string | null
  material: string | null
  brand: string | null
  model: string | null
  serialNumber: string | null
  imageURL: string | null
  location: string
  specificArea: string | null
  date: string
  approximateTime: string | null
  description: string | null
  /** Category-specific optional extras, e.g. { author: "...", edition: "..." } */
  extraDetails: Record<string, string>
  status: ReportStatus
  adminNote: string | null
  createdAt: number
  updatedAt: number
}

export interface ReportPrivateDetails {
  identifyingDetails: string | null
  serialNumber: string | null
}

export type ReportDraft = Omit<
  Report,
  'reportId' | 'userId' | 'status' | 'adminNote' | 'createdAt' | 'updatedAt' | 'imageURL' | 'serialNumber'
> & {
  serialNumber: string | null
  identifyingDetails: string | null
}

export type MatchLevel = 'HIGH' | 'POSSIBLE' | 'LOW'

export interface MatchFactor {
  label: string
  result: 'match' | 'partial' | 'different' | 'unknown'
}

export interface MatchResult {
  score: number
  level: MatchLevel
  factors: MatchFactor[]
}

export interface Match {
  matchId: string
  lostReportId: string
  foundReportId: string
  lostUserId: string
  foundUserId: string
  score: number
  matchedFactors: MatchFactor[]
  status: 'SUGGESTED' | 'DISMISSED'
  createdAt: number
}

export type ClaimStatus = 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'MORE_INFO_REQUIRED'

export interface Claim {
  claimId: string
  reportId: string
  reportItemName: string
  reportOwnerId: string
  linkedLostReportId: string | null
  claimantId: string
  claimantName: string
  explanation: string
  verificationAnswer: string | null
  status: ClaimStatus
  adminNote: string | null
  createdAt: number
  updatedAt: number
}

export interface AppNotification {
  notificationId: string
  userId: string
  title: string
  message: string
  type: 'report' | 'match' | 'claim' | 'system'
  link: string | null
  read: boolean
  createdAt: number
}
