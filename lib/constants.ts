
import type { ClaimStatus, ReportStatus } from './types'

export const CATEGORIES = [
  'Electronics',
  'Documents',
  'Books & Stationery',
  'Bags',
  'Accessories',
  'Clothing',
  'Keys',
  'Personal Items',
  'Other',
] as const

export const LOCATIONS = [
  'CSE Block',
  'Library',
  'Main Gate',
  'Cafeteria',
  'Auditorium',
  'Sports Ground',
  'Parking',
  'Hostel',
  'Laboratory',
  'Classroom',
  'Other',
] as const

export type DetailFieldKey =
  | 'brand'
  | 'model'
  | 'serialNumber'
  | 'color'
  | 'size'
  | 'material'
  | 'deviceType'
  | 'author'
  | 'subject'
  | 'edition'

export interface DetailField {
  key: DetailFieldKey
  label: string
  placeholder: string
}

const FIELD: Record<DetailFieldKey, DetailField> = {
  brand: { key: 'brand', label: 'Brand', placeholder: 'e.g. Casio, Apple, Nike' },
  model: { key: 'model', label: 'Model', placeholder: 'e.g. fx-991ES Plus' },
  serialNumber: { key: 'serialNumber', label: 'Serial Number', placeholder: 'Kept private — used only for verification' },
  color: { key: 'color', label: 'Color', placeholder: 'e.g. Black' },
  size: { key: 'size', label: 'Size', placeholder: 'e.g. Small, M, 15 inch' },
  material: { key: 'material', label: 'Material', placeholder: 'e.g. Leather, Plastic' },
  deviceType: { key: 'deviceType', label: 'Device Type', placeholder: 'e.g. Calculator, Earbuds, Phone' },
  author: { key: 'author', label: 'Author', placeholder: 'e.g. H.C. Verma' },
  subject: { key: 'subject', label: 'Subject', placeholder: 'e.g. Physics' },
  edition: { key: 'edition', label: 'Edition', placeholder: 'e.g. 3rd Edition' },
}

/** Category-specific optional fields. Every field is optional — none are ever required. */
export const CATEGORY_FIELDS: Record<string, DetailField[]> = {
  Electronics: [FIELD.deviceType, FIELD.brand, FIELD.model, FIELD.serialNumber, FIELD.color],
  'Books & Stationery': [FIELD.author, FIELD.subject, FIELD.edition, { ...FIELD.color, label: 'Cover Color' }],
  Clothing: [FIELD.brand, FIELD.size, FIELD.color, FIELD.material],
  Bags: [FIELD.brand, FIELD.color, FIELD.material, { ...FIELD.size, label: 'Approximate Size' }],
  Accessories: [FIELD.brand, FIELD.color, FIELD.material],
  Documents: [FIELD.color],
  Keys: [FIELD.color, FIELD.material],
  'Personal Items': [FIELD.brand, FIELD.color, FIELD.size, FIELD.material],
  Other: [FIELD.color, FIELD.size, FIELD.material],
}

/** Fields stored in Report.extraDetails rather than top-level columns. */
export const EXTRA_DETAIL_KEYS: DetailFieldKey[] = ['deviceType', 'author', 'subject', 'edition']

export const EXTRA_DETAIL_LABELS: Record<string, string> = {
  deviceType: 'Device Type',
  author: 'Author',
  subject: 'Subject',
  edition: 'Edition',
}

/** Statuses visible to everyone browsing/searching. */
export const PUBLIC_STATUSES: ReportStatus[] = [
  'VERIFIED',
  'ACTIVE',
  'POSSIBLE_MATCH',
  'CLAIMED',
]

/** Statuses considered "open" — still eligible for matching and claims. */
export const OPEN_STATUSES: ReportStatus[] = [
  'VERIFIED',
  'ACTIVE',
  'POSSIBLE_MATCH',
  'CLAIMED',
]

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  PENDING: 'Pending Review',
  VERIFIED: 'Verified',
  ACTIVE: 'Active',
  POSSIBLE_MATCH: 'Possible Match',
  CLAIMED: 'Claimed',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
}

export const CLAIM_STATUS_LABELS: Record<ClaimStatus, string> = {
  UNDER_REVIEW: 'Under Review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  MORE_INFO_REQUIRED: 'More Information Required',
}

export const MATCH_THRESHOLDS = {
  high: 80,
  possible: 55,
} as const

export const COLLEGE_EMAIL_DOMAIN = process.env.NEXT_PUBLIC_COLLEGE_EMAIL_DOMAIN?.trim().toLowerCase() || null
