'use client'

import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface SimpleSelectProps {
  id?: string
  value: string
  onChange: (value: string) => void
  options: readonly string[] | { value: string; label: string }[]
  placeholder?: string
  className?: string
  invalid?: boolean
}

export function SimpleSelect({ id, value, onChange, options, placeholder, className, invalid }: SimpleSelectProps) {
  const normalized = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
  return (
    <Select
      value={value || null}
      onValueChange={(next) => onChange((next as string | null) ?? '')}
      items={normalized}
    >
      <SelectTrigger id={id} className={cn('w-full', className)} aria-invalid={invalid || undefined}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {normalized.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
