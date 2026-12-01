import type { ReactNode } from 'react'
import { AlertCircle } from 'lucide-react'
import type { SurfaceTone } from './button'

export interface ErrorStateProps {
  title?: string
  message: string
  action?: ReactNode
  tone?: SurfaceTone
  compact?: boolean
  className?: string
}

export function ErrorState({
  title,
  message,
  action,
  tone = 'light',
  compact = false,
  className = '',
}: ErrorStateProps) {
  const isDark = tone === 'dark'

  if (compact) {
    return (
      <div
        role="alert"
        className={[
          'flex items-start gap-2.5 rounded-cx-input border px-3.5 py-3 font-ui text-[13.5px] leading-[1.45]',
          isDark
            ? 'border-semantic-error/35 bg-semantic-error/12 text-[#F5A3A3]'
            : 'border-semantic-error/25 bg-semantic-error/[0.06] text-semantic-error',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-semantic-error"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          {title ? <p className="font-semibold">{title}</p> : null}
          <p>{message}</p>
        </div>
      </div>
    )
  }

  return (
    <div
      role="alert"
      className={[
        'flex flex-col items-center justify-center rounded-cx-card border px-6 py-10 text-center',
        isDark
          ? 'border-semantic-error/30 bg-cx-dark-surface text-pure'
          : 'border-semantic-error/20 bg-pure text-carbon',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-semantic-error/12 text-semantic-error">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      {title ? <h3 className="font-display text-cx-label">{title}</h3> : null}
      <p
        className={[
          'mt-1.5 max-w-sm font-ui text-cx-body',
          isDark ? 'text-cx-dark-muted' : 'text-cx-slate',
        ].join(' ')}
      >
        {message}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}
