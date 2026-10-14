'use client'
import Link from 'next/link'
import { useAuth } from '@/components/providers/auth-provider'
import { useMyReports, useMyMatches, useMyClaims } from '@/lib/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ButtonLink } from '@/components/ui/button-link'
export default function DashboardPage(){
 const {profile}=useAuth(); const reports=useMyReports(); const matches=useMyMatches(); const claims=useMyClaims()
 const tiles=[{title:'My Reports',value:reports.data?.length??'—',href:'/my-reports',desc:'Track your lost and found submissions'},{title:'Possible Matches',value:matches.data?.length??'—',href:'/matches',desc:'Review items that may match yours'},{title:'My Claims',value:claims.data?.length??'—',href:'/my-claims',desc:'Follow up on ownership claims'}]
 return <main className="mx-auto max-w-6xl px-4 py-10"><p className="text-sm text-primary font-medium">Your account</p><h1 className="mt-2 text-3xl font-bold">Welcome{profile?.name?`, ${profile.name}`:''}!</h1><p className="mt-2 text-muted-foreground">Manage your campus lost and found activity from one place.</p><div className="mt-8 grid gap-4 md:grid-cols-3">{tiles.map(t=><Card key={t.title}><CardHeader><CardTitle>{t.title}</CardTitle></CardHeader><CardContent><p className="text-3xl font-bold">{t.value}</p><p className="mt-2 text-sm text-muted-foreground">{t.desc}</p><ButtonLink className="mt-4" href={t.href}>Open</ButtonLink></CardContent></Card>)}</div><section className="mt-8 rounded-xl border p-6"><h2 className="text-xl font-semibold">Report an item</h2><p className="mt-2 text-muted-foreground">Lost something or found an item on campus? Create a report so the team can review it.</p><div className="mt-4 flex flex-wrap gap-3"><ButtonLink href="/report-lost">Report lost item</ButtonLink><ButtonLink variant="outline" href="/report-found">Report found item</ButtonLink><ButtonLink variant="outline" href="/browse">Browse items</ButtonLink></div></section></main>
}
