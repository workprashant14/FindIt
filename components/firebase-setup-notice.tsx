import { TriangleAlertIcon } from 'lucide-react'
import { isFirebaseConfigured } from '@/lib/firebase'

export function FirebaseSetupNotice() {
  if (isFirebaseConfigured) return null
  return (
    <div role="status" className="border-b border-warning/40 bg-warning/15 px-4 py-2.5 text-sm text-warning-foreground">
      <div className="mx-auto flex max-w-6xl items-start gap-2">
        <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          <span className="font-medium">Firebase is not connected yet.</span> Add your{' '}
          <code className="font-mono text-xs">NEXT_PUBLIC_FIREBASE_*</code> variables to a <code className="font-mono text-xs">.env.local</code> file and restart the dev server to enable sign-in and reports. See README.md for the setup guide.
        </p>
      </div>
    </div>
  )
}
