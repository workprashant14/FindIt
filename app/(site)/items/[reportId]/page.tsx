
'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useMyReports, useReport } from '@/lib/hooks'
import { useAuth } from '@/components/providers/auth-provider'
import { createClaim } from '@/lib/services/claims'
import { Button } from '@/components/ui/button'
import { ButtonLink } from '@/components/ui/button-link'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { OPEN_STATUSES, REPORT_STATUS_LABELS } from '@/lib/constants'

export default function ItemDetailPage() {
  const params = useParams<{ reportId: string }>()
  const id = params.reportId
  const { data: r, error, isLoading } = useReport(id)
  const { data: myReports } = useMyReports()
  const { user, profile } = useAuth()
  const router = useRouter()

  const [explanation, setExplanation] = useState('')
  const [answer, setAnswer] = useState('')
  const [linkedLostReportId, setLinkedLostReportId] = useState('')
  const [busy, setBusy] = useState(false)

  const myOpenLostReports = (myReports ?? []).filter(
    (report) =>
      report.type === 'lost' &&
      report.userId === user?.uid &&
      OPEN_STATUSES.includes(report.status),
  )

  async function claim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    console.log('[FindIt] Claim form submitted', { reportId: id })

    if (!user || !profile) {
      router.push(`/login?next=${encodeURIComponent(`/items/${id}`)}`)
      return
    }

    if (!r || r.type !== 'found' || r.userId === user.uid) {
      toast.error('You cannot claim this item.')
      return
    }

    if (!OPEN_STATUSES.includes(r.status)) {
      toast.error('This item is no longer available for claims.')
      return
    }

    if (explanation.trim().length < 10) {
      toast.error(
        'Please explain why this item belongs to you (at least 10 characters).',
      )
      return
    }

    setBusy(true)

    try {
      console.log('[FindIt] Calling createClaim', { reportId: r.reportId })

      await createClaim({
        report: r,
        claimantId: user.uid,
        claimantName: profile.name,
        explanation: explanation.trim(),
        verificationAnswer: answer.trim() || null,
        linkedLostReportId: linkedLostReportId || null,
      })

      console.log('[FindIt] Claim created successfully')
      toast.success('Claim submitted for admin verification.')
      router.push('/my-claims')
    } catch (e) {
      console.error('[FindIt] Claim submission failed:', e)
      toast.error(
        e instanceof Error
          ? e.message
          : 'Claim could not be submitted. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      {isLoading ? (
        <p className="py-12 text-muted-foreground">Loading item…</p>
      ) : error ? (
        <p className="py-12 text-destructive">
          We could not load this item. Please try again later.
        </p>
      ) : !r ? (
        <div className="py-12">
          <h1 className="text-2xl font-bold">Item not found</h1>
          <p className="mt-2 text-muted-foreground">
            This report may be private, removed or not yet approved.
          </p>
          <ButtonLink className="mt-4" href="/browse">
            Back to Browse
          </ButtonLink>
        </div>
      ) : (
        <>
          <Link href="/browse" className="text-sm text-primary underline">
            ← Browse items
          </Link>

          <div className="mt-5 grid gap-7 md:grid-cols-2">
            {r.imageURL ? (
              <img
                src={r.imageURL}
                alt={r.itemName}
                className="max-h-[440px] w-full rounded-xl border object-contain bg-muted"
              />
            ) : (
              <div className="flex min-h-64 items-center justify-center rounded-xl border bg-muted text-muted-foreground">
                No photo provided
              </div>
            )}

            <section>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-muted px-3 py-1 text-xs capitalize">
                  {r.type}
                </span>
                <span className="rounded-full border px-3 py-1 text-xs">
                  {REPORT_STATUS_LABELS[r.status]}
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-bold">{r.itemName}</h1>

              <p className="mt-2 text-muted-foreground">
                {r.category} · {r.location}
                {r.specificArea ? ` · ${r.specificArea}` : ''}
              </p>

              <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Date</dt>
                  <dd className="mt-1 font-medium">{r.date}</dd>
                </div>

                <div>
                  <dt className="text-muted-foreground">Approx. time</dt>
                  <dd className="mt-1 font-medium">
                    {r.approximateTime || 'Not specified'}
                  </dd>
                </div>

                {r.color && (
                  <div>
                    <dt className="text-muted-foreground">Color</dt>
                    <dd className="mt-1 font-medium">{r.color}</dd>
                  </div>
                )}

                {r.brand && (
                  <div>
                    <dt className="text-muted-foreground">Brand</dt>
                    <dd className="mt-1 font-medium">{r.brand}</dd>
                  </div>
                )}
              </dl>

              <p className="mt-5 whitespace-pre-wrap text-sm leading-6">
                {r.description || 'No additional description provided.'}
              </p>

              <p className="mt-5 text-xs text-muted-foreground">
                Report ID: {r.reportId}. Private verification details are not shown publicly.
              </p>
            </section>
          </div>

          {r.type === 'found' &&
            r.status !== 'RESOLVED' &&
            r.status !== 'REJECTED' &&
            r.status !== 'PENDING' &&
            user?.uid !== r.userId && (
              <form onSubmit={claim} className="mt-8 rounded-xl border p-6">
                <h2 className="text-xl font-semibold">Claim this item</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Describe identifying details. An admin will verify your claim before the item is returned.
                </p>

                <div className="mt-4 space-y-2">
                  <Label htmlFor="linked-lost-report">
                    Link to your Lost report (optional)
                  </Label>

                  <select
                    id="linked-lost-report"
                    value={linkedLostReportId}
                    onChange={(e) => setLinkedLostReportId(e.target.value)}
                    disabled={busy}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">No linked Lost report</option>
                    {myOpenLostReports.map((report) => (
                      <option key={report.reportId} value={report.reportId}>
                        {report.itemName} — {report.date} ({report.reportId})
                      </option>
                    ))}
                  </select>

                  <p className="text-xs text-muted-foreground">
                    Select your earlier Lost report if it refers to this item.
                    Only your own open Lost reports are shown.
                  </p>
                </div>

                <div className="mt-4 space-y-2">
                  <Label htmlFor="claim-explanation">
                    Why do you believe this is yours? *
                  </Label>
                  <Textarea
                    id="claim-explanation"
                    required
                    minLength={10}
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    placeholder="Describe identifying features or circumstances…"
                  />
                </div>

                <div className="mt-4 space-y-2">
                  <Label htmlFor="claim-answer">
                    Additional private verification details (optional)
                  </Label>
                  <Input
                    id="claim-answer"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="A detail that is not shown in the public listing"
                  />
                </div>

                <Button className="mt-4" type="submit" disabled={busy}>
                  {busy ? 'Submitting…' : 'Submit claim'}
                </Button>
              </form>
            )}
        </>
      )}
    </main>
  )
}
