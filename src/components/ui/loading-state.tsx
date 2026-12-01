import { Loader2 } from 'lucide-react'
import type { SurfaceTone } from './button'

export interface LoadingStateProps {
  label?: string
  description?: string
  tone?: SurfaceTone
  compact?: boolean
  className?: string
}

export function LoadingState({
  label = 'Carregando informações…',
  description,
  tone = 'light',
  compact = false,
  className = '',
}: LoadingStateProps) {
  const isDark = tone === 'dark'

  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'flex flex-col items-center justify-center text-center',
        compact ? 'gap-2 py-6' : 'gap-3 py-12 px-5',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Loader2
        className={[
          'animate-spin text-gold',
          compact ? 'h-5 w-5' : 'h-6 w-6',
        ].join(' ')}
        aria-hidden="true"
      />
      <p
        className={[
          'font-ui text-cx-body font-medium',
          isDark ? 'text-pure' : 'text-carbon',
        ].join(' ')}
      >
        {label}
      </p>
      {description ? (
        <p
          className={[
            'max-w-sm font-ui text-cx-caption',
            isDark ? 'text-cx-dark-muted' : 'text-cx-slate',
          ].join(' ')}
        >
          {description}
        </p>
      ) : null}
    </div>
  )
}
