
'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { UserRound, Mail, GraduationCap, BookOpen, CalendarDays, Save, LoaderCircle } from 'lucide-react'
import { useAuth } from '@/components/providers/auth-provider'
import { PROFILE_ERROR_MESSAGES } from '@/lib/errors'
import { logoutUser } from '@/lib/services/auth'
import { updateUserProfile } from '@/lib/services/users'
import type { UserProfile } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

export default function ProfilePage() {
  const router = useRouter()
  const { user, profile, loading, profileStatus, profileError, refreshProfile } = useAuth()
  const [retrying, setRetrying] = useState(false)

  const [name, setName] = useState('')
  const [department, setDepartment] = useState('')
  const [course, setCourse] = useState('')
  const [year, setYear] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (profile) {
      setName(profile.name ?? '')
      setDepartment(profile.department ?? '')
      setCourse(profile.course ?? '')
      setYear(profile.year ?? '')
    }
  }, [profile])

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!user || !profile) {
      toast.error('We could not load your profile. Please try again or log in again.')
      return
    }

    if (!name.trim()) {
      toast.error('Please enter your name.')
      return
    }

    setSaving(true)

    try {
      await updateUserProfile(user.uid, {
        name: name.trim(),
        department: department.trim() || null,
        course: course.trim() || null,
        year: year.trim() || null,
      })

      await refreshProfile()
      toast.success('Your profile has been updated.')
    } catch (error) {
      console.error('[profile] update failed:', error)
      toast.error('We could not update your profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2">
        <LoaderCircle className="size-5 animate-spin" />
        <p className="text-sm text-muted-foreground">Loading your profile...</p>
      </div>
    )
  }

  if (user && !profile) {
    const message = profileError
      ? PROFILE_ERROR_MESSAGES[profileError]
      : 'Your profile could not be found. Please try again.'
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-semibold">Unable to load your profile</h1>
        <p className="mt-2 text-sm text-muted-foreground" role="alert">
          {message}
        </p>
        <div className="mt-5 flex gap-3">
          <Button
            type="button"
            disabled={retrying || profileStatus === 'loading'}
            onClick={async () => {
              setRetrying(true)
              await refreshProfile()
              setRetrying(false)
            }}
          >
            {retrying || profileStatus === 'loading' ? 'Retrying...' : 'Try again'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              await logoutUser()
              router.replace('/login')
            }}
          >
            Log out
          </Button>
        </div>
      </div>
    )
  }

  if (!user || !profile) return null

  const fields = [
    { label: 'Department', value: department, set: setDepartment, icon: GraduationCap, placeholder: 'e.g. Computer Science' },
    { label: 'Course', value: course, set: setCourse, icon: BookOpen, placeholder: 'e.g. B.Tech' },
    { label: 'Year', value: year, set: setYear, icon: CalendarDays, placeholder: 'e.g. 1st Year' },
  ]

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <div className="mb-8">
        <p className="text-sm font-medium text-primary">Account Settings</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">My Profile</h1>
        <p className="mt-2 text-muted-foreground">
          Manage your personal and academic details here.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card">
        <div className="flex items-center gap-4 border-b bg-muted/30 p-6">
          <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserRound className="size-8" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold">{profile.name}</h2>
            <p className="truncate text-sm text-muted-foreground">{profile.email}</p>
            <span className="mt-2 inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-medium capitalize text-primary">
              {profile.role}
            </span>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6 p-6">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <div className="relative">
              <UserRound className="absolute top-3 left-3 size-4 text-muted-foreground" />
              <Input
                id="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="pl-9"
                placeholder="Enter your full name"
                required
                maxLength={100}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <div className="relative">
              <Mail className="absolute top-3 left-3 size-4 text-muted-foreground" />
              <Input id="email" value={profile.email} readOnly className="pl-9 bg-muted/40" />
            </div>
            <p className="text-xs text-muted-foreground">Your email address cannot be changed here.</p>
          </div>

          {fields.map(({ label, value, set, icon: Icon, placeholder }) => {
            const id = label.toLowerCase()

            return (
              <div className="space-y-2" key={id}>
                <Label htmlFor={id}>{label}</Label>
                <div className="relative">
                  <Icon className="absolute top-3 left-3 size-4 text-muted-foreground" />
                  <Input
                    id={id}
                    value={value}
                    onChange={(event) => set(event.target.value)}
                    className="pl-9"
                    placeholder={placeholder}
                    maxLength={100}
                  />
                </div>
              </div>
            )
          })}

          <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setName(profile.name ?? '')
                setDepartment(profile.department ?? '')
                setCourse(profile.course ?? '')
                setYear(profile.year ?? '')
              }}
              disabled={saving}
            >
              Reset Changes
            </Button>

            <Button type="submit" disabled={saving}>
              {saving ? (
                <LoaderCircle className="mr-2 size-4 animate-spin" />
              ) : (
                <Save className="mr-2 size-4" />
              )}
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
