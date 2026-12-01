'use client'

import { usePathname } from 'next/navigation'

type Props = {
  tone?: 'dark' | 'light'
  showTagline?: boolean
  className?: string
}

export function CockpitMark({ tone = 'dark', showTagline = true, className = '' }: Props) {
  const pathname = usePathname()
  const text = tone === 'dark' ? 'text-white' : 'text-graphite'
  const muted = tone === 'dark' ? 'text-white/50' : 'text-ck-muted'
  const rule = tone === 'dark' ? 'bg-white/20' : 'bg-ck-border'

  return (
    <div
      key={pathname}
      className={`ck-mark-in flex items-center gap-2.5 ${className}`}
    >
      <span className="flex h-[18px] items-end gap-[3px]" aria-hidden={true}>
        <span className="ck-mark-bar h-[9px] w-[3px] rounded-[1px] bg-yellow" />
        <span className="ck-mark-bar ck-mark-bar-2 h-[13px] w-[3px] rounded-[1px] bg-yellow" />
        <span className="ck-mark-bar ck-mark-bar-3 h-[18px] w-[3px] rounded-[1px] bg-yellow" />
      </span>
      <span className={`ck-mark-word font-brand text-[15px] font-bold tracking-[0.06em] ${text}`}>
        COCKPIT ELEITORAL
      </span>
      {showTagline ? (
        <>
          <span
            className={`ck-mark-tag ml-1 hidden h-3.5 w-px lg:block ${rule}`}
            aria-hidden={true}
          />
          <span
            className={`ck-mark-tag hidden text-[9px] font-medium uppercase leading-tight tracking-[0.16em] lg:inline ${muted}`}
          >
            Plataforma de
            <br />
            inteligência eleitoral
          </span>
        </>
      ) : null}
    </div>
  )
}
