'use client'

import Link from 'next/link'
import { useAuth } from '@/components/providers/auth-provider'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function HomeCtas() {
  const { user } = useAuth()
  const lostHref = user ? '/report-lost' : '/login?next=/report-lost'
  const foundHref = user ? '/report-found' : '/login?next=/report-found'
  return (
    <div className="flex flex-wrap gap-3">
      <Link href={lostHref} className={cn(buttonVariants({ size: 'lg' }), 'bg-lost text-lost-foreground hover:bg-lost/90')}>
        I lost something
      </Link>
      <Link href={foundHref} className={cn(buttonVariants({ size: 'lg' }), 'bg-found text-found-foreground hover:bg-found/90')}>
        I found something
      </Link>
      <Link href="/browse" className={buttonVariants({ size: 'lg', variant: 'outline' })}>
        Browse items
      </Link>
    </div>
  )
}
