'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  BellIcon,
  ClipboardListIcon,
  FileSearchIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MenuIcon,
  SearchIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UserIcon,
} from 'lucide-react'
import { useAuth } from '@/components/providers/auth-provider'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useNotifications } from '@/lib/hooks'
import { logoutUser } from '@/lib/services/auth'
import { cn } from '@/lib/utils'
import { Logo } from './logo'

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboardIcon, auth: true },
  { href: '/browse', label: 'Browse Items', icon: SearchIcon, auth: false },
  { href: '/matches', label: 'Matches', icon: SparklesIcon, auth: true },
  { href: '/my-reports', label: 'My Reports', icon: ClipboardListIcon, auth: true },
  { href: '/my-claims', label: 'My Claims', icon: FileSearchIcon, auth: true },
]

function initials(name: string | undefined | null) {
  return (name ?? '?')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export function SiteHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, profile, isAdmin, loading } = useAuth()
  const { data: notifications } = useNotifications()
  const unread = notifications?.filter((n) => !n.read).length ?? 0
  const links = NAV.filter((item) => !item.auth || user)

  async function handleLogout() {
    await logoutUser()
    router.push('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link href={user ? '/dashboard' : '/'} className="shrink-0" aria-label="Campus Lost & Found home">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden flex-1 items-center gap-1 md:flex">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                pathname.startsWith(item.href) && 'bg-muted text-foreground',
              )}
            >
              {item.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              href="/admin"
              className={cn(
                'rounded-md px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-accent',
                pathname.startsWith('/admin') && 'bg-accent',
              )}
            >
              Admin
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {!loading && !user && (
            <>
              <Link href="/login" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                Log in
              </Link>
              <Link href="/register" className={buttonVariants({ size: 'sm' })}>
                Sign up
              </Link>
            </>
          )}

          {user && (
            <>
              <Link
                href="/notifications"
                className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'relative')}
                aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
              >
                <BellIcon />
                {unread > 0 && (
                  <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-lost px-1 text-[10px] leading-4 font-semibold text-lost-foreground">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button variant="ghost" size="icon" className="rounded-full" aria-label="Account menu" />}
                >
                  <Avatar className="size-8">
                    <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                      {initials(profile?.name ?? user.displayName)}
                    </AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>
                      <div className="flex flex-col">
                        <span className="truncate text-sm font-medium text-foreground">
                          {profile?.name ?? user.displayName}
                        </span>
                        <span className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
                      </div>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem onClick={() => router.push('/profile')}>
                      <UserIcon />
                      Profile
                    </DropdownMenuItem>
                    {isAdmin && (
                      <DropdownMenuItem onClick={() => router.push('/admin')}>
                        <ShieldCheckIcon />
                        Admin Dashboard
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem onClick={handleLogout}>
                      <LogOutIcon />
                      Log out
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}

          <Sheet>
            <SheetTrigger render={<Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu" />}>
              <MenuIcon />
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <nav aria-label="Mobile" className="flex flex-col gap-1 px-4">
                {links.map((item) => (
                  <SheetClose
                    key={item.href}
                    render={
                      <Link
                        href={item.href}
                        className={cn(
                          'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium hover:bg-muted',
                          pathname.startsWith(item.href) && 'bg-muted',
                        )}
                      />
                    }
                  >
                    <item.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                    {item.label}
                  </SheetClose>
                ))}
                {isAdmin && (
                  <SheetClose
                    render={
                      <Link
                        href="/admin"
                        className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-primary hover:bg-accent"
                      />
                    }
                  >
                    <ShieldCheckIcon className="size-4" aria-hidden="true" />
                    Admin Dashboard
                  </SheetClose>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
