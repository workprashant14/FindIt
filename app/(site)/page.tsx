import Image from 'next/image'
import Link from 'next/link'
import { ArrowRightIcon, ClipboardPenIcon, ShieldCheckIcon, SparklesIcon } from 'lucide-react'
import { FirebaseSetupNotice } from '@/components/firebase-setup-notice'
import { RecentFoundItems } from '@/components/home/recent-found-items'
import { HomeCtas } from '@/components/home/home-ctas'
import { buttonVariants } from '@/components/ui/button'

const STEPS = [
  {
    icon: ClipboardPenIcon,
    title: 'Report in a minute',
    body: 'Only the item name, category, location and date are required. Add a photo or details if you have them.',
  },
  {
    icon: SparklesIcon,
    title: 'Get possible matches',
    body: 'Verified lost and found reports are compared automatically. You see a match score and what lined up.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Claim with confidence',
    body: 'Private details like serial numbers stay hidden. An admin verifies ownership before anything is handed over.',
  },
]

export default function HomePage() {
  return (
    <>
      <section className="border-b bg-card">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
          <div className="flex flex-col gap-6">
            <FirebaseSetupNotice />
            <p className="text-sm font-medium tracking-wide text-primary uppercase">Campus Lost &amp; Found</p>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Lost something on campus? Let&apos;s get it back to you.
            </h1>
            <p className="max-w-prose text-lg text-pretty text-muted-foreground">
              Report lost or found items, browse verified reports, and get notified when a possible match turns up —
              all reviewed by your college&apos;s lost &amp; found team.
            </p>
            <HomeCtas />
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border bg-muted">
            <Image
              src="/images/hero-lost-found.png"
              alt="Student belongings like a calculator, keys, ID card and earbuds laid out with tags"
              fill
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="how-it-works" className="mx-auto max-w-6xl px-4 py-14">
        <h2 id="how-it-works" className="text-2xl font-semibold tracking-tight">
          How it works
        </h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-3 rounded-xl border bg-card p-6">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <step.icon className="size-4.5" aria-hidden="true" />
                </span>
                <span className="text-sm text-muted-foreground">Step {i + 1}</span>
              </div>
              <h3 className="font-semibold">{step.title}</h3>
              <p className="text-sm text-pretty text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="recent-found" className="mx-auto max-w-6xl px-4 pb-16">
        <div className="flex items-end justify-between gap-4">
          <h2 id="recent-found" className="text-2xl font-semibold tracking-tight">
            Recently found
          </h2>
          <Link href="/browse" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            Browse all
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </div>
        <div className="mt-6">
          <RecentFoundItems />
        </div>
      </section>
    </>
  )
}
