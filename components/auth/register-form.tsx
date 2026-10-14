'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { CircleAlertIcon } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSeparator } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { COLLEGE_EMAIL_DOMAIN } from '@/lib/constants'
import { friendlyError } from '@/lib/errors'
import { isFirebaseConfigured } from '@/lib/firebase'
import { registerUser } from '@/lib/services/auth'
import { PasswordInput } from './password-input'

type Errors = Partial<Record<'name' | 'email' | 'password' | 'confirm', string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function RegisterForm() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', department: '', course: '', year: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const update = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  function validate(): Errors {
    const next: Errors = {}
    if (!form.name.trim()) next.name = 'Please enter your full name.'
    const email = form.email.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(email)) next.email = 'Please enter a valid email address.'
    else if (COLLEGE_EMAIL_DOMAIN && !email.endsWith(`@${COLLEGE_EMAIL_DOMAIN}`))
      next.email = `Please use your college email (@${COLLEGE_EMAIL_DOMAIN}).`
    if (form.password.length < 8) next.password = 'Password must be at least 8 characters.'
    if (form.confirm !== form.password) next.confirm = 'Passwords do not match.'
    return next
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setSubmitting(true)
    try {
      await registerUser(form)
      router.replace('/login?registered=1')
    } catch (err) {
      setFormError(friendlyError(err, 'Unable to create your account. Please try again.'))
      setSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Create your account</CardTitle>
        <CardDescription>Students sign up here. Admin access is granted separately by the college.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate>
          <FieldGroup>
            {formError && (
              <Alert variant="destructive">
                <CircleAlertIcon />
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}
            <Field data-invalid={!!errors.name || undefined}>
              <FieldLabel htmlFor="name">Full name</FieldLabel>
              <Input id="name" autoComplete="name" value={form.name} onChange={update('name')} aria-invalid={!!errors.name || undefined} />
              {errors.name && <FieldError>{errors.name}</FieldError>}
            </Field>
            <Field data-invalid={!!errors.email || undefined}>
              <FieldLabel htmlFor="email">College email</FieldLabel>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder={COLLEGE_EMAIL_DOMAIN ? `you@${COLLEGE_EMAIL_DOMAIN}` : 'you@college.edu'}
                value={form.email}
                onChange={update('email')}
                aria-invalid={!!errors.email || undefined}
              />
              {errors.email && <FieldError>{errors.email}</FieldError>}
            </Field>
            <Field data-invalid={!!errors.password || undefined}>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <PasswordInput
                id="password"
                autoComplete="new-password"
                value={form.password}
                onChange={update('password')}
                aria-invalid={!!errors.password || undefined}
              />
              {errors.password ? <FieldError>{errors.password}</FieldError> : <FieldDescription>At least 8 characters.</FieldDescription>}
            </Field>
            <Field data-invalid={!!errors.confirm || undefined}>
              <FieldLabel htmlFor="confirm">Confirm password</FieldLabel>
              <PasswordInput
                id="confirm"
                autoComplete="new-password"
                value={form.confirm}
                onChange={update('confirm')}
                aria-invalid={!!errors.confirm || undefined}
              />
              {errors.confirm && <FieldError>{errors.confirm}</FieldError>}
            </Field>

            <FieldSeparator>Optional</FieldSeparator>

            <Field>
              <FieldLabel htmlFor="department">Department</FieldLabel>
              <Input id="department" placeholder="e.g. Computer Science" value={form.department} onChange={update('department')} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="course">Course</FieldLabel>
                <Input id="course" placeholder="e.g. B.Tech" value={form.course} onChange={update('course')} />
              </Field>
              <Field>
                <FieldLabel htmlFor="year">Year</FieldLabel>
                <Input id="year" placeholder="e.g. 2nd" value={form.year} onChange={update('year')} />
              </Field>
            </div>

            <Button type="submit" disabled={submitting || !isFirebaseConfigured} className="w-full">
              {submitting && <Spinner data-icon="inline-start" />}
              {submitting ? 'Creating account…' : 'Create account'}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        Already have an account?&nbsp;
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Log in
        </Link>
      </CardFooter>
    </Card>
  )
}
