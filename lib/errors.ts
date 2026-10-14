/**
 * Converts any thrown error (Firebase or otherwise) into a friendly, human-readable message.
 * Raw technical errors are logged to the console for developers but never shown to users.
 */
const FRIENDLY_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Incorrect email or password. Please try again.',
  'auth/wrong-password': 'Incorrect email or password. Please try again.',
  'auth/user-not-found': 'Incorrect email or password. Please try again.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/email-already-in-use': 'An account with this email already exists. Try logging in instead.',
  'auth/weak-password': 'Please choose a stronger password.',
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
  'auth/network-request-failed': 'We couldn\u2019t reach the server. Please check your connection and try again.',
  'auth/user-disabled': 'This account has been disabled. Please contact the administrator.',
  'permission-denied': 'You don\u2019t have permission to do that.',
  unavailable: 'The service is temporarily unavailable. Please try again in a moment.',
  'storage/unauthorized': 'We couldn\u2019t upload your photo. You can continue without one.',
  'storage/quota-exceeded': 'Photo storage is full right now. You can continue without a photo.',
  'app/profile-setup-failed':
    'Your account was created, but we could not finish setting up your profile. Please log in with the same email and password to complete setup.',
  FIREBASE_NOT_CONFIGURED: 'The app isn\u2019t connected to Firebase yet. Please add the Firebase configuration.',
}

export function friendlyError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  console.error('[app error]', error)
  if (error && typeof error === 'object') {
    const code = 'code' in error ? String((error as { code: unknown }).code) : null
    if (code && FRIENDLY_MESSAGES[code]) return FRIENDLY_MESSAGES[code]
    const message = 'message' in error ? String((error as { message: unknown }).message) : null
    if (message && FRIENDLY_MESSAGES[message]) return FRIENDLY_MESSAGES[message]
  }
  return fallback
}

export type ProfileErrorKind = 'config' | 'auth' | 'permission' | 'network' | 'unknown'

/** Classifies a failure while loading or creating the user profile, without exposing technical details. */
export function classifyProfileError(error: unknown): ProfileErrorKind {
  const code = error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : ''
  const message = error instanceof Error ? error.message : ''
  if (message === 'FIREBASE_NOT_CONFIGURED') return 'config'
  if (code === 'permission-denied') return 'permission'
  if (code === 'unauthenticated' || code.startsWith('auth/')) return 'auth'
  if (code === 'unavailable' || code === 'deadline-exceeded' || code === 'auth/network-request-failed') return 'network'
  return 'unknown'
}

export const PROFILE_ERROR_MESSAGES: Record<ProfileErrorKind, string> = {
  config: 'The app is not connected to Firebase. Add your Firebase settings to .env.local and restart the dev server.',
  auth: 'Your session could not be verified. Please log out and log in again.',
  permission:
    'Your profile could not be read because of a permissions error. The Firestore security rules may not be published, or your profile document is invalid.',
  network: 'We could not reach the server. Please check your internet connection and try again.',
  unknown: 'We could not load your profile because of an unexpected error. Please try again.',
}
