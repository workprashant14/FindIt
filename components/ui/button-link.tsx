import Link from 'next/link'
import type { ComponentProps } from 'react'
import type { VariantProps } from 'class-variance-authority'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type ButtonLinkProps = ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>

/**
 * A real <a> element styled like a Button. Use this instead of nesting a Link inside a Button,
 * which would produce invalid nested interactive elements (<button><a/></button>).
 */
export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
