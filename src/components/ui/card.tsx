import type { HTMLAttributes } from 'react'
import type { SurfaceTone } from './button'

export type CardVariant = 'default' | 'elevated' | 'subtle'
export type CardPadding = 'none' | 'sm' | 'md' | 'lg'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant
  padding?: CardPadding
  tone?: SurfaceTone
}

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
}

function getCardClasses(variant: CardVariant, tone: SurfaceTone): string {
  if (tone === 'dark') {
    if (variant === 'elevated') {
      return 'border border-cx-dark-border bg-cx-dark-elevated text-pure shadow-cx-dark'
    }
    if (variant === 'subtle') {
      return 'border border-white/[0.06] bg-white/[0.03] text-pure'
    }
    return 'border border-cx-dark-border bg-cx-dark-surface text-pure'
  }

  if (variant === 'elevated') {
    return 'border border-mist bg-pure text-carbon shadow-cx-card'
  }
  if (variant === 'subtle') {
    return 'border border-mist/80 bg-cloud text-carbon'
  }
  return 'border border-mist bg-pure text-carbon shadow-cx-subtle'
}

export function Card({
  variant = 'default',
  padding = 'md',
  tone = 'light',
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        'rounded-cx-card',
        getCardClasses(variant, tone),
        PADDING_CLASSES[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </div>
  )
}
