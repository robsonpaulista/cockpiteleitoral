import type { ReactNode } from 'react'
import { Inbox } from 'lucide-react'
import type { SurfaceTone } from './button'

export interface EmptyStateProps {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
  tone?: SurfaceTone
  className?: string
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  tone = 'light',
  className = '',
}: EmptyStateProps) {
  const isDark = tone === 'dark'

  return (
    <div
      className={[
        'flex flex-col items-center justify-center rounded-cx-card border px-6 py-10 text-center',
        isDark
          ? 'border-cx-dark-border bg-cx-dark-surface text-pure'
          : 'border-mist bg-pure text-carbon',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className={[
          'mb-4 flex h-12 w-12 items-center justify-center rounded-full',
          isDark
            ? 'bg-cx-dark-elevated text-cx-dark-muted'
            : 'bg-cloud text-cx-slate',
        ].join(' ')}
      >
        {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="font-display text-cx-label">{title}</h3>
      {description ? (
        <p
          className={[
            'mt-1.5 max-w-sm font-ui text-cx-body',
            isDark ? 'text-cx-dark-muted' : 'text-cx-slate',
          ].join(' ')}
        >
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}
