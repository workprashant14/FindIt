import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore'
import { firestore } from '@/lib/firebase'
import type { UserProfile, UserRole } from '@/lib/types'

export type NewProfileInput = Pick<UserProfile, 'name' | 'email' | 'department' | 'course' | 'year'>

/** Creates a student profile. The role is always 'student'; Firestore rules reject anything else. */
export async function createUserProfile(userId: string, data: NewProfileInput): Promise<UserProfile> {
  const profile: UserProfile = {
    userId,
    ...data,
    role: 'student',
    photoURL: null,
    createdAt: Date.now(),
  }
  await setDoc(doc(firestore(), 'users', userId), profile)
  return profile
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(firestore(), 'users', userId))
  return snap.exists() ? (snap.data() as UserProfile) : null
}

/** Only these fields can be edited by the user. Email, role and userId are protected by Firestore rules. */
export function updateUserProfile(
  userId: string,
  data: Partial<Pick<UserProfile, 'name' | 'department' | 'course' | 'year'>>,
) {
  return updateDoc(doc(firestore(), 'users', userId), data)
}

export async function listUsers(): Promise<UserProfile[]> {
  const snap = await getDocs(collection(firestore(), 'users'))
  return snap.docs.map((d) => d.data() as UserProfile).sort((a, b) => b.createdAt - a.createdAt)
}

/** Admin-only (enforced by Firestore rules). */
export function setUserRole(userId: string, role: UserRole) {
  return updateDoc(doc(firestore(), 'users', userId), { role })
}
