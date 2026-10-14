import { collection, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore'
import { firestore } from '@/lib/firebase'
import type { Match } from '@/lib/types'

export async function listMyMatches(userId: string): Promise<Match[]> {
  const db = firestore()
  const [asLoser, asFinder] = await Promise.all([
    getDocs(query(collection(db, 'matches'), where('lostUserId', '==', userId))),
    getDocs(query(collection(db, 'matches'), where('foundUserId', '==', userId))),
  ])
  const byId = new Map<string, Match>()
  for (const d of [...asLoser.docs, ...asFinder.docs]) byId.set(d.id, d.data() as Match)
  return [...byId.values()].filter((m) => m.status !== 'DISMISSED').sort((a, b) => b.score - a.score)
}

export async function listAllMatches(): Promise<Match[]> {
  const snap = await getDocs(collection(firestore(), 'matches'))
  return snap.docs.map((d) => d.data() as Match).sort((a, b) => b.createdAt - a.createdAt)
}

export async function getMatch(matchId: string): Promise<Match | null> {
  try {
    const snap = await getDoc(doc(firestore(), 'matches', matchId))
    return snap.exists() ? (snap.data() as Match) : null
  } catch (error) {
    if ((error as { code?: string }).code === 'permission-denied') return null
    throw error
  }
}

export function dismissMatch(matchId: string) {
  return updateDoc(doc(firestore(), 'matches', matchId), { status: 'DISMISSED' })
}
