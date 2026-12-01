import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'md' | 'lg'
export type SurfaceTone = 'light' | 'dark'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  tone?: SurfaceTone
  loading?: boolean
  loadingLabel?: string
  fullWidth?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

function getVariantClasses(variant: ButtonVariant, tone: SurfaceTone): string {
  if (variant === 'primary') {
    return [
      'bg-gold text-carbon font-semibold',
      'hover:bg-gold-hover',
      'active:scale-[0.99]',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2',
      tone === 'dark' ? 'focus-visible:ring-offset-carbon' : 'focus-visible:ring-offset-pure',
    ].join(' ')
  }

  if (variant === 'secondary') {
    if (tone === 'dark') {
      return [
        'border border-cx-dark-border bg-cx-dark-surface text-pure font-medium',
        'hover:bg-cx-dark-elevated hover:border-white/20',
        'active:scale-[0.99]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-carbon',
      ].join(' ')
    }
    return [
      'border border-mist bg-pure text-carbon font-medium shadow-cx-subtle',
      'hover:bg-cloud',
      'active:scale-[0.99]',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-pure',
    ].join(' ')
  }

  if (variant === 'danger') {
    return [
      'bg-semantic-error text-pure font-semibold',
      'hover:brightness-110',
      'active:scale-[0.99]',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-semantic-error focus-visible:ring-offset-2',
      tone === 'dark' ? 'focus-visible:ring-offset-carbon' : 'focus-visible:ring-offset-pure',
    ].join(' ')
  }

  if (tone === 'dark') {
    return [
      'bg-transparent text-cx-dark-muted font-medium',
      'hover:bg-white/[0.06] hover:text-pure',
      'active:scale-[0.99]',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-carbon',
    ].join(' ')
  }

  return [
    'bg-transparent text-cx-slate font-medium',
    'hover:bg-cloud hover:text-carbon',
    'active:scale-[0.99]',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-pure',
  ].join(' ')
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-[48px] px-5 text-[15px] rounded-cx-button',
  lg: 'min-h-[52px] px-6 text-[15px] rounded-cx-button-lg',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    tone = 'light',
    loading = false,
    loadingLabel,
    fullWidth = false,
    leftIcon,
    rightIcon,
    disabled,
    type = 'button',
    className = '',
    children,
    ...rest
  },
  ref,
) {
  const isDisabled = Boolean(disabled || loading)

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={[
        'relative inline-flex select-none items-center justify-center gap-2 font-ui',
        'transition-[background-color,border-color,color,transform,opacity] duration-cx-press ease-cx-out',
        'disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100',
        SIZE_CLASSES[size],
        getVariantClasses(variant, tone),
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {/* Mantém geometria estável durante loading para evitar salto de layout */}
      <span
        className={[
          'inline-flex items-center justify-center gap-2',
          loading ? 'invisible' : 'visible',
        ].join(' ')}
      >
        {leftIcon ? <span className="shrink-0">{leftIcon}</span> : null}
        <span>{children}</span>
        {rightIcon ? <span className="shrink-0">{rightIcon}</span> : null}
      </span>

      {loading ? (
        <span className="absolute inset-0 inline-flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {loadingLabel ? <span>{loadingLabel}</span> : null}
        </span>
      ) : null}
    </button>
  )
})
