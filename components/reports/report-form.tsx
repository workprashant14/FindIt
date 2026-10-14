'use client'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createReport } from '@/lib/services/reports'
import { CATEGORIES, LOCATIONS, CATEGORY_FIELDS, EXTRA_DETAIL_KEYS } from '@/lib/constants'
import { useAuth } from '@/components/providers/auth-provider'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import type { ReportDraft } from '@/lib/types'
export function ReportForm({type}:{type:'lost'|'found'}){
 const {user,profile}=useAuth(); const router=useRouter(); const [busy,setBusy]=useState(false); const [photo,setPhoto]=useState<File|null>(null)
 const [v,setV]=useState({itemName:'',category:'Electronics',color:'',size:'',material:'',brand:'',model:'',serialNumber:'',deviceType:'',author:'',subject:'',edition:'',location:'Library',specificArea:'',date:new Date().toISOString().slice(0,10),approximateTime:'',description:'',identifyingDetails:''})
 const set=(k:string,val:string)=>setV(old=>({...old,[k]:val}))
 async function submit(e:FormEvent){e.preventDefault();if(!user||!profile){toast.error('Please log in again.');return}setBusy(true)
 try{
 const extraDetails:Record<string,string>={}; for(const k of EXTRA_DETAIL_KEYS) if(v[k as keyof typeof v]) extraDetails[k]=v[k as keyof typeof v]
 const draft:ReportDraft={type,itemName:v.itemName.trim(),category:v.category,color:v.color||null,size:v.size||null,material:v.material||null,brand:v.brand||null,model:v.model||null,serialNumber:v.serialNumber||null,location:v.location,specificArea:v.specificArea||null,date:v.date,approximateTime:v.approximateTime||null,description:v.description.trim()||null,extraDetails,identifyingDetails:v.identifyingDetails.trim()||null}
 const result=await createReport(user.uid,draft,photo);toast.success(`Report submitted: ${result.reportId}. It will appear publicly after admin review.`);if(result.photoUploadFailed)toast.warning('Report saved, but photo upload failed.');router.push('/my-reports')
 }catch(err){console.error(err);toast.error('We could not submit your report. Please check your details and try again.')}finally{setBusy(false)}}
 const categoryFields=CATEGORY_FIELDS[v.category]??[]
 return <form onSubmit={submit} className="mt-6 space-y-5 rounded-xl border bg-card p-5 md:p-7">
 <div className="grid gap-5 sm:grid-cols-2"><div className="space-y-2"><Label>Item name *</Label><Input required maxLength={100} value={v.itemName} onChange={e=>set('itemName',e.target.value)} placeholder="e.g. Black scientific calculator"/></div><div className="space-y-2"><Label>Category *</Label><select className="h-10 w-full rounded-md border bg-background px-3" value={v.category} onChange={e=>set('category',e.target.value)}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></div><div className="space-y-2"><Label>Campus location *</Label><select className="h-10 w-full rounded-md border bg-background px-3" value={v.location} onChange={e=>set('location',e.target.value)}>{LOCATIONS.map(c=><option key={c}>{c}</option>)}</select></div><div className="space-y-2"><Label>Specific area</Label><Input value={v.specificArea} onChange={e=>set('specificArea',e.target.value)} placeholder="e.g. second-floor reading area"/></div><div className="space-y-2"><Label>Date {type==='lost'?'lost':'found'} *</Label><Input type="date" required value={v.date} onChange={e=>set('date',e.target.value)}/></div><div className="space-y-2"><Label>Approximate time</Label><Input type="time" value={v.approximateTime} onChange={e=>set('approximateTime',e.target.value)}/></div></div>
 <div className="grid gap-5 sm:grid-cols-2">{categoryFields.map(f=><div key={f.key} className="space-y-2"><Label>{f.label}{f.key==='serialNumber'?' (private)':''}</Label><Input value={v[f.key as keyof typeof v] as string} onChange={e=>set(f.key,e.target.value)} placeholder={f.placeholder}/></div>)}</div>
 <div className="space-y-2"><Label>Description</Label><Textarea value={v.description} onChange={e=>set('description',e.target.value)} placeholder="Any extra details that help identify the item" maxLength={1500}/></div>
 <div className="space-y-2"><Label>Private identifying details (only owner/admin)</Label><Textarea value={v.identifyingDetails} onChange={e=>set('identifyingDetails',e.target.value)} placeholder="Marks, contents or details not visible to the public" maxLength={1000}/></div>
 <div className="space-y-2"><Label>Photo (optional, JPG/PNG, max 5 MB)</Label><Input type="file" accept="image/jpeg,image/png" onChange={e=>setPhoto(e.target.files?.[0]??null)}/></div>
 <div className="flex flex-wrap gap-3"><Button type="submit" disabled={busy}>{busy?'Submitting…':'Submit report'}</Button><Button type="button" variant="outline" onClick={()=>router.back()} disabled={busy}>Cancel</Button></div>
 </form>
}
