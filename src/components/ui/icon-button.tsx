import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { SurfaceTone } from './button'

export type IconButtonVariant = 'ghost' | 'surface' | 'primary'
export type IconButtonSize = 'sm' | 'md'

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string
  icon: ReactNode
  variant?: IconButtonVariant
  size?: IconButtonSize
  tone?: SurfaceTone
}

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: 'h-10 w-10 rounded-[10px]',
  md: 'h-12 w-12 rounded-cx-button',
}

function getVariantClasses(variant: IconButtonVariant, tone: SurfaceTone): string {
  if (variant === 'primary') {
    return [
      'bg-gold text-carbon hover:bg-gold-hover',
      'focus-visible:ring-gold',
      tone === 'dark' ? 'focus-visible:ring-offset-carbon' : 'focus-visible:ring-offset-pure',
    ].join(' ')
  }

  if (variant === 'surface') {
    if (tone === 'dark') {
      return [
        'border border-cx-dark-border bg-cx-dark-surface text-pure',
        'hover:bg-cx-dark-elevated hover:border-white/20',
        'focus-visible:ring-gold focus-visible:ring-offset-carbon',
      ].join(' ')
    }
    return [
      'border border-mist bg-pure text-carbon shadow-cx-subtle',
      'hover:bg-cloud',
      'focus-visible:ring-gold focus-visible:ring-offset-pure',
    ].join(' ')
  }

  if (tone === 'dark') {
    return [
      'bg-transparent text-cx-dark-muted hover:bg-white/[0.06] hover:text-pure',
      'focus-visible:ring-gold focus-visible:ring-offset-carbon',
    ].join(' ')
  }

  return [
    'bg-transparent text-cx-slate hover:bg-cloud hover:text-carbon',
    'focus-visible:ring-gold focus-visible:ring-offset-pure',
  ].join(' ')
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    icon,
    variant = 'ghost',
    size = 'md',
    tone = 'light',
    type = 'button',
    className = '',
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={[
        'inline-flex shrink-0 items-center justify-center',
        'transition-[background-color,border-color,color,transform] duration-cx-press ease-cx-out',
        'active:scale-[0.96]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100',
        SIZE_CLASSES[size],
        getVariantClasses(variant, tone),
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {icon}
    </button>
  )
})
