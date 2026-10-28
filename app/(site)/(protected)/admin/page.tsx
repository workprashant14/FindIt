'use client'

import { useAdminReports, useAdminClaims } from '@/lib/hooks'
import { approveReport, rejectReport } from '@/lib/services/reports'
import {
  approveClaim,
  rejectClaim,
  requestClaimInfo,
} from '@/lib/services/claims'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { REPORT_STATUS_LABELS, CLAIM_STATUS_LABELS } from '@/lib/constants'
import { RequireAdmin } from '@/components/layout/route-guards'

function AdminContent() {
  const reports = useAdminReports()
  const claims = useAdminClaims()

  const [busy, setBusy] = useState('')
  const [notes, setNotes] = useState<Record<string, string>>({})

  async function action(
    id: string,
    fn: () => Promise<unknown>,
    msg: string,
  ) {
    setBusy(id)

    try {
      await fn()
      await Promise.all([reports.mutate(), claims.mutate()])
      toast.success(msg)
    } catch (e) {
      console.error(e)
      toast.error('The action could not be completed. Please try again.')
    } finally {
      setBusy('')
    }
  }

  const allReports = reports.data ?? []
  const allClaims = claims.data ?? []

  const pendingReports = allReports.filter(
    (r) => r.status === 'PENDING',
  )

  const resolvedReports = allReports.filter(
    (r) => r.status === 'RESOLVED',
  )

  const pendingClaims = allClaims.filter(
    (c) =>
      c.status === 'UNDER_REVIEW' ||
      c.status === 'MORE_INFO_REQUIRED',
  )

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Admin Dashboard</h1>

      <p className="mt-2 text-muted-foreground">
        Review reports and verify ownership claims. Admin access is required.
      </p>

      {/* Dashboard summary */}
      <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total reports',
            value: reports.data?.length,
          },
          {
            label: 'Pending review',
            value: reports.data
              ? pendingReports.length
              : undefined,
          },
          {
            label: 'Open claims',
            value: claims.data
              ? pendingClaims.length
              : undefined,
          },
          {
            label: 'Resolved items',
            value: reports.data
              ? resolvedReports.length
              : undefined,
          },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border p-4">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-2xl font-bold">
              {s.value ?? '—'}
            </p>
          </div>
        ))}
      </section>

      {/* Resolved Items */}
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Resolved Items</h2>

        <p className="mt-1 text-sm text-muted-foreground">
          History of resolved Lost and Found reports. These reports are
          retained for admin records and are not shown in public listings.
        </p>

        {reports.isLoading ? (
          <p className="py-6">Loading resolved items…</p>
        ) : reports.error ? (
          <p className="py-6 text-destructive">
            Could not load resolved items.
          </p>
        ) : resolvedReports.length === 0 ? (
          <p className="mt-3 rounded-lg border p-5 text-sm text-muted-foreground">
            No resolved items yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {resolvedReports.map((r) => (
              <article
                key={r.reportId}
                className="rounded-xl border p-5"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="font-semibold">
                    {r.itemName}{' '}
                    <span className="font-normal capitalize">
                      ({r.type})
                    </span>
                  </h3>

                  <span className="text-xs text-muted-foreground">
                    {r.reportId} · {REPORT_STATUS_LABELS[r.status]}
                  </span>
                </div>

                <p className="mt-1 text-sm text-muted-foreground">
                  {r.category} · {r.location} · {r.date}
                </p>

                <p className="mt-2 text-sm">{r.description}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Reports awaiting review */}
      <section className="mt-10">
        <h2 className="text-xl font-semibold">
          Reports awaiting review
        </h2>

        {reports.isLoading ? (
          <p className="py-6">Loading reports…</p>
        ) : reports.error ? (
          <p className="py-6 text-destructive">
            Could not load reports.
          </p>
        ) : pendingReports.length === 0 ? (
          <p className="mt-3 rounded-lg border p-5 text-sm text-muted-foreground">
            No pending reports.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {pendingReports.map((r) => (
              <article
                key={r.reportId}
                className="rounded-xl border p-5"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="font-semibold">
                    {r.itemName}{' '}
                    <span className="font-normal capitalize">
                      ({r.type})
                    </span>
                  </h3>

                  <span className="text-xs text-muted-foreground">
                    {r.reportId} · {REPORT_STATUS_LABELS[r.status]}
                  </span>
                </div>

                <p className="mt-1 text-sm text-muted-foreground">
                  {r.category} · {r.location} · {r.date}
                </p>

                <p className="mt-2 text-sm">{r.description}</p>

                <Input
                  className="mt-3"
                  placeholder="Optional admin note (used if rejecting)"
                  value={notes[r.reportId] ?? ''}
                  onChange={(e) =>
                    setNotes((n) => ({
                      ...n,
                      [r.reportId]: e.target.value,
                    }))
                  }
                />

                <div className="mt-3 flex gap-2">
                  <Button
                    disabled={!!busy}
                    onClick={() =>
                      action(
                        r.reportId,
                        () => approveReport(r),
                        'Report approved; matching has been checked.',
                      )
                    }
                  >
                    {busy === r.reportId
                      ? 'Working…'
                      : 'Approve & match'}
                  </Button>

                  <Button
                    variant="destructive"
                    disabled={!!busy}
                    onClick={() =>
                      action(
                        r.reportId,
                        () => rejectReport(r, notes[r.reportId] ?? ''),
                        'Report rejected.',
                      )
                    }
                  >
                    Reject
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Claims awaiting review */}
      <section className="mt-10">
        <h2 className="text-xl font-semibold">
          Claims awaiting review
        </h2>

        {claims.isLoading ? (
          <p className="py-6">Loading claims…</p>
        ) : claims.error ? (
          <p className="py-6 text-destructive">
            Could not load claims.
          </p>
        ) : pendingClaims.length === 0 ? (
          <p className="mt-3 rounded-lg border p-5 text-sm text-muted-foreground">
            No claims to review.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {pendingClaims.map((c) => (
              <article
                key={c.claimId}
                className="rounded-xl border p-5"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="font-semibold">
                    {c.reportItemName}
                  </h3>

                  <span className="text-xs text-muted-foreground">
                    {CLAIM_STATUS_LABELS[c.status]}
                  </span>
                </div>

                <p className="mt-1 text-sm text-muted-foreground">
                  Claimant: {c.claimantName} · Report: {c.reportId}
                </p>

                <p className="mt-2 text-sm">{c.explanation}</p>

                {c.verificationAnswer && (
                  <p className="mt-2 text-sm">
                    Verification details: {c.verificationAnswer}
                  </p>
                )}

                <Input
                  className="mt-3"
                  placeholder="Admin note / additional info request"
                  value={notes[c.claimId] ?? ''}
                  onChange={(e) =>
                    setNotes((n) => ({
                      ...n,
                      [c.claimId]: e.target.value,
                    }))
                  }
                />

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    disabled={!!busy}
                    onClick={() =>
                      action(
                        c.claimId,
                        () => approveClaim(c, notes[c.claimId] ?? ''),
                        'Claim approved.',
                      )
                    }
                  >
                    Approve claim
                  </Button>

                  <Button
                    variant="outline"
                    disabled={!!busy}
                    onClick={() =>
                      action(
                        c.claimId,
                        () =>
                          requestClaimInfo(
                            c,
                            notes[c.claimId] ||
                              'Please provide additional identifying details.',
                          ),
                        'Requested more information.',
                      )
                    }
                  >
                    Request info
                  </Button>

                  <Button
                    variant="destructive"
                    disabled={!!busy}
                    onClick={() =>
                      action(
                        c.claimId,
                        () => rejectClaim(c, notes[c.claimId] ?? ''),
                        'Claim rejected.',
                      )
                    }
                  >
                    Reject claim
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

export default function AdminPage() {
  return (
    <RequireAdmin>
      <AdminContent />
    </RequireAdmin>
  )
}