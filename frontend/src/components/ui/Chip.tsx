import type { ReactNode } from 'react'

interface ChipProps {
  children: ReactNode
  className?: string
}

export function Chip({ children, className = '' }: ChipProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-paper-100 px-2.5 py-0.5 text-xs text-ink-600 ${className}`}
    >
      {children}
    </span>
  )
}
