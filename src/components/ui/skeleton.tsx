import type { HTMLAttributes } from 'react'
import type { SurfaceTone } from './button'

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  tone?: SurfaceTone
  rounded?: 'sm' | 'md' | 'lg' | 'full'
}

const ROUNDED_CLASSES: Record<NonNullable<SkeletonProps['rounded']>, string> = {
  sm: 'rounded-md',
  md: 'rounded-cx-input',
  lg: 'rounded-cx-card',
  full: 'rounded-full',
}

export function Skeleton({
  tone = 'light',
  rounded = 'md',
  className = '',
  ...rest
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={[
        'animate-pulse motion-reduce:animate-none',
        tone === 'dark' ? 'bg-cx-dark-elevated' : 'bg-mist/75',
        ROUNDED_CLASSES[rounded],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    />
  )
}
