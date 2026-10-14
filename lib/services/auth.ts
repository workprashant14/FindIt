import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { firebaseAuth } from '@/lib/firebase'
import { createUserProfile, getUserProfile } from './users'
import type { UserProfile } from '@/lib/types'

export interface RegisterInput {
  name: string
  email: string
  password: string
  department?: string
  course?: string
  year?: string
}

let registrationsInFlight = 0

/** True while registerUser() is running, so the auth provider does not try to create the profile at the same time. */
export function isRegistrationInProgress() {
  return registrationsInFlight > 0
}

export class ProfileSetupError extends Error {
  readonly code = 'app/profile-setup-failed'
  constructor() {
    super('PROFILE_SETUP_FAILED')
  }
}

/**
 * Creates the account + Firestore profile, then signs out so the user logs in explicitly.
 * New accounts are ALWAYS students. Admin access is granted separately by an administrator.
 *
 * If the Auth account is created but the profile write fails, the user is signed out and a
 * ProfileSetupError is thrown. Logging in later recovers the missing profile (see loginUser and
 * the auth provider), so no duplicate account is ever needed.
 */
export async function registerUser(input: RegisterInput) {
  const auth = firebaseAuth()
  registrationsInFlight++
  try {
    const credential = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password)
    try {
      await updateProfile(credential.user, { displayName: input.name.trim() })
      await createUserProfile(credential.user.uid, {
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        department: input.department?.trim() || null,
        course: input.course?.trim() || null,
        year: input.year?.trim() || null,
      })
    } catch (error) {
      console.error('[register] account created but profile setup failed', error)
      await signOut(auth).catch(() => undefined)
      throw new ProfileSetupError()
    }
    await signOut(auth)
  } finally {
    registrationsInFlight--
  }
}

export async function loginUser(email: string, password: string, rememberMe: boolean): Promise<UserProfile> {
  const auth = firebaseAuth()
  await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence)
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
  const existing = await getUserProfile(credential.user.uid)
  if (existing) return existing
  // Profile may be missing if the account was created from the Firebase console.
  return createUserProfile(credential.user.uid, {
    name: credential.user.displayName ?? email.split('@')[0],
    email: email.trim().toLowerCase(),
    department: null,
    course: null,
    year: null,
  })
}

export function logoutUser() {
  return signOut(firebaseAuth())
}

export function resetPassword(email: string) {
  return sendPasswordResetEmail(firebaseAuth(), email.trim())
}
