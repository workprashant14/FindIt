import { differenceInCalendarDays, parseISO } from 'date-fns'
import { MATCH_THRESHOLDS } from './constants'
import type { MatchFactor, MatchLevel, MatchResult, Report } from './types'

/**
 * Rule-based "possible match" engine.
 *
 * Core rules:
 *  - Only information that BOTH reports provide is scored. Missing info is ignored, never a mismatch.
 *  - The result is a likelihood, never a confirmation of ownership.
 *  - Score = points earned / points available (for the factors that could be compared) × 100.
 */
const WEIGHTS = {
  category: 20,
  itemName: 20,
  brand: 10,
  color: 10,
  location: 15,
  date: 15,
  description: 10,
} as const

type MatchableReport = Pick<
  Report,
  'itemName' | 'category' | 'brand' | 'color' | 'location' | 'date' | 'description' | 'type'
>

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'my', 'of', 'and', 'or', 'with', 'in', 'on', 'at', 'to', 'for', 'is', 'it', 'its',
  'this', 'that', 'was', 'near', 'some', 'one', 'item', 'lost', 'found',
])

function normalize(value: string | null | undefined): string {
  return (value ?? '').toLowerCase().trim()
}

function tokenize(value: string | null | undefined): Set<string> {
  const tokens = normalize(value)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t))
    // Very light stemming so "calculators" ≈ "calculator", "keys" ≈ "key".
    .map((t) => (t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : t))
  return new Set(tokens)
}

/** Overlap relative to the shorter text: "Calculator" vs "Scientific Calculator" → 1.0 */
function overlapRatio(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0
  let shared = 0
  for (const token of a) if (b.has(token)) shared++
  return shared / Math.min(a.size, b.size)
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0
  let shared = 0
  for (const token of a) if (b.has(token)) shared++
  return shared / (a.size + b.size - shared)
}

function hasValue(value: string | null | undefined): value is string {
  const v = normalize(value)
  return v.length > 0 && v !== 'unknown' && v !== 'n/a' && v !== 'na' && v !== '-'
}

export function getMatchLevel(score: number): MatchLevel {
  if (score >= MATCH_THRESHOLDS.high) return 'HIGH'
  if (score >= MATCH_THRESHOLDS.possible) return 'POSSIBLE'
  return 'LOW'
}

export function matchLevelLabel(level: MatchLevel): string {
  if (level === 'HIGH') return 'High Potential Match'
  if (level === 'POSSIBLE') return 'Possible Match'
  return 'Low Similarity'
}

export function compareReports(a: MatchableReport, b: MatchableReport): MatchResult {
  const factors: MatchFactor[] = []
  let earned = 0
  let available = 0

  function score(weight: number, ratio: number, label: string, partialLabel?: string, differentLabel?: string) {
    available += weight
    earned += weight * ratio
    if (ratio >= 0.99) factors.push({ label, result: 'match' })
    else if (ratio > 0) factors.push({ label: partialLabel ?? label, result: 'partial' })
    else factors.push({ label: differentLabel ?? label, result: 'different' })
  }

  // Category — always provided.
  const sameCategory = normalize(a.category) === normalize(b.category)
  score(WEIGHTS.category, sameCategory ? 1 : 0, 'Same category', undefined, 'Different category')

  // Item name — always provided.
  const nameRatio = overlapRatio(tokenize(a.itemName), tokenize(b.itemName))
  score(
    WEIGHTS.itemName,
    nameRatio >= 0.6 ? 1 : nameRatio >= 0.3 ? 0.5 : 0,
    'Similar item name',
    'Partially similar item name',
    'Different item name',
  )

  // Brand — only when both reports include it.
  if (hasValue(a.brand) && hasValue(b.brand)) {
    const brandRatio = normalize(a.brand) === normalize(b.brand) ? 1 : overlapRatio(tokenize(a.brand), tokenize(b.brand))
    score(WEIGHTS.brand, brandRatio >= 0.99 ? 1 : 0, 'Same brand', undefined, 'Different brand')
  } else {
    factors.push({ label: 'Brand information unavailable', result: 'unknown' })
  }

  // Color — only when both reports include it.
  if (hasValue(a.color) && hasValue(b.color)) {
    const colorRatio = overlapRatio(tokenize(a.color), tokenize(b.color))
    score(WEIGHTS.color, colorRatio >= 0.99 ? 1 : colorRatio > 0 ? 0.5 : 0, 'Same color', 'Similar color', 'Different color')
  } else {
    factors.push({ label: 'Color information unavailable', result: 'unknown' })
  }

  // Location — "Other" is too vague to compare, so it is ignored.
  if (normalize(a.location) !== 'other' && normalize(b.location) !== 'other') {
    score(
      WEIGHTS.location,
      normalize(a.location) === normalize(b.location) ? 1 : 0,
      'Same location',
      undefined,
      'Different location',
    )
  } else {
    factors.push({ label: 'Exact location unclear', result: 'unknown' })
  }

  // Date proximity — a found date before the lost date is unlikely.
  if (a.date && b.date) {
    const lost = a.type === 'lost' ? a : b
    const found = a.type === 'lost' ? b : a
    const signedDiff = differenceInCalendarDays(parseISO(found.date), parseISO(lost.date))
    const diff = a.type === b.type ? Math.abs(signedDiff) : signedDiff
    let ratio = 0
    if (diff >= -1 && diff <= 1) ratio = 1
    else if (diff >= 0 && diff <= 3) ratio = 0.7
    else if (diff >= 0 && diff <= 7) ratio = 0.4
    score(WEIGHTS.date, ratio, diff === 0 ? 'Same date' : 'Close date', 'Dates are a few days apart', 'Dates are far apart')
  }

  // Description — only when both reports include one.
  if (hasValue(a.description) && hasValue(b.description)) {
    const descRatio = jaccard(tokenize(a.description), tokenize(b.description))
    score(
      WEIGHTS.description,
      descRatio >= 0.25 ? 1 : descRatio >= 0.1 ? 0.5 : 0,
      'Similar description',
      'Some description overlap',
      'Descriptions differ',
    )
  }

  const finalScore = available === 0 ? 0 : Math.round((earned / available) * 100)
  return { score: finalScore, level: getMatchLevel(finalScore), factors }
}

/** Finds possible matches for a report among candidates of the opposite type. */
export function findPossibleMatches(report: Report, candidates: Report[]) {
  return candidates
    .filter((c) => c.type !== report.type && c.reportId !== report.reportId && c.userId !== report.userId)
    .map((candidate) => ({ candidate, result: compareReports(report, candidate) }))
    .filter(({ result }) => result.score >= MATCH_THRESHOLDS.possible)
    .sort((x, y) => y.result.score - x.result.score)
}

/** Finds existing reports of the SAME type that look similar (used for the "Similar Reports Found" warning). */
export function findSimilarReports(draft: MatchableReport, existing: Report[]) {
  return existing
    .filter((r) => r.type === draft.type)
    .map((r) => ({ report: r, result: compareReports(draft, r) }))
    .filter(({ result }) => result.score >= MATCH_THRESHOLDS.high)
    .sort((x, y) => y.result.score - x.result.score)
}
