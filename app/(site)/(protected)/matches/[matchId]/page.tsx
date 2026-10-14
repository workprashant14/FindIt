'use client'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useMatch } from '@/lib/hooks'
import { getReport } from '@/lib/services/reports'
import { dismissMatch } from '@/lib/services/matches'
import { useEffect, useState } from 'react'
import type { Report } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { ButtonLink } from '@/components/ui/button-link'
import { toast } from 'sonner'
export default function MatchDetailPage(){const {matchId}=useParams<{matchId:string}>();const {data:match,error,isLoading,mutate}=useMatch(matchId);const [lost,setLost]=useState<Report|null>(null);const [found,setFound]=useState<Report|null>(null);const [busy,setBusy]=useState(false)
 useEffect(()=>{if(!match)return;let live=true;Promise.all([getReport(match.lostReportId),getReport(match.foundReportId)]).then(([a,b])=>{if(live){setLost(a);setFound(b)}}).catch(console.error);return()=>{live=false}},[match])
 async function dismiss(){if(!match)return;setBusy(true);try{await dismissMatch(match.matchId);await mutate();toast.success('Match dismissed.')}catch{toast.error('Could not dismiss match.')}finally{setBusy(false)}}
 return <main className="mx-auto max-w-4xl px-4 py-10"><Link href="/matches" className="text-sm text-primary underline">← Back to matches</Link>{isLoading?<p className="py-10">Loading match…</p>:error||!match?<p className="py-10 text-muted-foreground">Match not found or not available to your account.</p>:<><h1 className="mt-4 text-3xl font-bold">Possible Match</h1><p className="mt-2 text-muted-foreground">Similarity score: {match.score}%. This is a suggestion, not confirmation of ownership.</p><div className="mt-6 grid gap-4 md:grid-cols-2">{[{title:'Lost report',report:lost,id:match.lostReportId},{title:'Found report',report:found,id:match.foundReportId}].map(x=><article key={x.id} className="rounded-xl border p-5"><p className="text-sm text-muted-foreground">{x.title}</p><h2 className="mt-2 text-xl font-semibold">{x.report?.itemName??x.id}</h2><p className="mt-1 text-sm text-muted-foreground">{x.report?`${x.report.category} · ${x.report.location}`:'Report details unavailable'}</p><ButtonLink variant="outline" className="mt-4" href={`/items/${x.id}`}>View report</ButtonLink></article>)}</div><section className="mt-6 rounded-xl border p-5"><h2 className="font-semibold">Matching factors</h2><ul className="mt-3 space-y-2 text-sm">{match.matchedFactors.map((f,i)=><li key={i} className="flex justify-between gap-3"><span>{f.label}</span><span className="capitalize text-muted-foreground">{f.result}</span></li>)}</ul></section><Button variant="outline" className="mt-5" onClick={dismiss} disabled={busy||match.status==='DISMISSED'}>{busy?'Saving…':'Dismiss this match'}</Button></>}</main>
}
