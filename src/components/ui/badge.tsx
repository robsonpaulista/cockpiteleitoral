import type { HTMLAttributes } from 'react'
import type { SurfaceTone } from './button'

export type BadgeVariant = 'neutral' | 'gold' | 'success' | 'error' | 'info'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  tone?: SurfaceTone
}

function getBadgeClasses(variant: BadgeVariant, tone: SurfaceTone): string {
  if (variant === 'gold') {
    return tone === 'dark'
      ? 'border-gold/30 bg-gold/15 text-gold'
      : 'border-gold/35 bg-gold-soft text-carbon'
  }
  if (variant === 'success') {
    return tone === 'dark'
      ? 'border-semantic-success/35 bg-semantic-success/15 text-[#4FD1A5]'
      : 'border-semantic-success/20 bg-semantic-success/10 text-semantic-success'
  }
  if (variant === 'error') {
    return tone === 'dark'
      ? 'border-semantic-error/40 bg-semantic-error/15 text-[#F28B8B]'
      : 'border-semantic-error/20 bg-semantic-error/10 text-semantic-error'
  }
  if (variant === 'info') {
    return tone === 'dark'
      ? 'border-semantic-info/40 bg-semantic-info/15 text-[#8AB4F8]'
      : 'border-semantic-info/20 bg-semantic-info/10 text-semantic-info'
  }

  return tone === 'dark'
    ? 'border-cx-dark-border bg-cx-dark-elevated text-cx-dark-muted'
    : 'border-mist bg-cloud text-cx-slate'
}

export function Badge({
  variant = 'neutral',
  tone = 'light',
  className = '',
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-ui text-cx-caption cx-tabular',
        getBadgeClasses(variant, tone),
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </span>
  )
}
