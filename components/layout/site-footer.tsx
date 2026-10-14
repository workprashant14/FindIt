import { Logo } from './logo'

export function SiteFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <Logo />
        <p className="text-pretty">
          Possible matches are suggestions only. Ownership is confirmed by an admin before any item is returned.
        </p>
      </div>
    </footer>
  )
}
