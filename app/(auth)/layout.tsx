import Link from 'next/link'
import { Logo } from '@/components/layout/logo'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 px-4 py-10">
      <Link href="/" aria-label="Campus Lost & Found home">
        <Logo />
      </Link>
      <main className="w-full max-w-md">{children}</main>
    </div>
  )
}
