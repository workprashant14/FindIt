import { RequireAuth } from '@/components/layout/route-guards'

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return <RequireAuth>{children}</RequireAuth>
}
