'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { CircleAlertIcon, MailCheckIcon } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { friendlyError } from '@/lib/errors'
import { isFirebaseConfigured } from '@/lib/firebase'
import { resetPassword } from '@/lib/services/auth'

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (!email.trim()) {
      setError('Please enter your email address.')
      return
    }
    setStatus('sending')
    try {
      await resetPassword(email.trim())
      setStatus('sent')
    } catch (err) {
      // Don't reveal whether an account exists for this email.
      if ((err as { code?: string })?.code === 'auth/user-not-found') setStatus('sent')
      else {
        setError(friendlyError(err))
        setStatus('idle')
      }
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Reset your password</CardTitle>
        <CardDescription>{"Enter your email and we'll send you a reset link."}</CardDescription>
      </CardHeader>
      <CardContent>
        {status === 'sent' ? (
          <Alert>
            <MailCheckIcon />
            <AlertDescription>
              If an account exists for {email}, a password reset link is on its way. Check your inbox and spam folder.
            </AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <FieldGroup>
              {error && (
                <Alert variant="destructive">
                  <CircleAlertIcon />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <Field>
                <FieldLabel htmlFor="email">College email</FieldLabel>
                <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Button type="submit" disabled={status === 'sending' || !isFirebaseConfigured} className="w-full">
                {status === 'sending' && <Spinner data-icon="inline-start" />}
                Send reset link
              </Button>
            </FieldGroup>
          </form>
        )}
      </CardContent>
      <CardFooter className="justify-center text-sm">
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Back to log in
        </Link>
      </CardFooter>
    </Card>
  )
}
