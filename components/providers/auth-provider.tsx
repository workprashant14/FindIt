'use client'

import { onAuthStateChanged, type User } from 'firebase/auth'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { classifyProfileError, type ProfileErrorKind } from '@/lib/errors'
import { firebaseAuth, isFirebaseConfigured } from '@/lib/firebase'
import { isRegistrationInProgress } from '@/lib/services/auth'
import { createUserProfile, getUserProfile } from '@/lib/services/users'
import type { UserProfile } from '@/lib/types'

export type ProfileStatus = 'idle' | 'loading' | 'ready' | 'error'

interface AuthContextValue {
  user: User | null
  profile: UserProfile | null
  /** True until Firebase has reported the auth state and the first profile load has finished. */
  loading: boolean
  profileStatus: ProfileStatus
  profileError: ProfileErrorKind | null
  isAdmin: boolean
  /** Reloads the profile from Firestore. Never throws; check profileStatus / profileError afterwards. */
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(isFirebaseConfigured)
  const [profileStatus, setProfileStatus] = useState<ProfileStatus>('idle')
  const [profileError, setProfileError] = useState<ProfileErrorKind | null>(null)

  // Each load gets a number; only the newest load may update state (prevents out-of-order results).
  const loadCounter = useRef(0)
  const mounted = useRef(true)

  const loadProfile = useCallback(async (authUser: User) => {
    const requestId = ++loadCounter.current
    const isCurrent = () => mounted.current && requestId === loadCounter.current
    setProfileStatus('loading')
    setProfileError(null)
    try {
      let result = await getUserProfile(authUser.uid)
      // Recovery: the Auth account exists but the profile document is missing (for example the profile
      // write failed during registration). Create a student profile; Firestore rules never allow another role.
      if (!result && !isRegistrationInProgress()) {
        const email = authUser.email?.trim().toLowerCase()
        if (email) {
          result = await createUserProfile(authUser.uid, {
            name: authUser.displayName?.trim() || email.split('@')[0],
            email,
            department: null,
            course: null,
            year: null,
          })
        }
      }
      if (!isCurrent()) return
      setProfile(result)
      setProfileStatus(result ? 'ready' : 'idle')
    } catch (error) {
      const kind = classifyProfileError(error)
      // Log only the error code and kind, never tokens or personal data.
      console.error('[auth] failed to load profile', {
        kind,
        code: error && typeof error === 'object' && 'code' in error ? (error as { code: unknown }).code : undefined,
      })
      if (!isCurrent()) return
      setProfile(null)
      setProfileError(kind)
      setProfileStatus('error')
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    if (!isFirebaseConfigured) return
    const unsubscribe = onAuthStateChanged(firebaseAuth(), async (nextUser) => {
      setUser(nextUser)
      if (nextUser) {
        await loadProfile(nextUser)
      } else {
        loadCounter.current++ // invalidate any in-flight profile load
        setProfile(null)
        setProfileStatus('idle')
        setProfileError(null)
      }
      if (mounted.current) setLoading(false)
    })
    return () => {
      mounted.current = false
      unsubscribe()
    }
  }, [loadProfile])

  const refreshProfile = useCallback(async () => {
    const current = isFirebaseConfigured ? firebaseAuth().currentUser : null
    if (current) await loadProfile(current)
  }, [loadProfile])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      profileStatus,
      profileError,
      isAdmin: profile?.role === 'admin',
      refreshProfile,
    }),
    [user, profile, loading, profileStatus, profileError, refreshProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
