'use client'

import { useEffect, useState } from 'react'

type IntroPhase = 'idle' | 'visible' | 'exiting' | 'done'

const INTRO_SESSION_KEY = 'cx_brand_intro_seen_v1'
const HOLD_DURATION_MS = 520
const TOTAL_DURATION_MS = 760

export function BrandIntro() {
  const [phase, setPhase] = useState<IntroPhase>('idle')

  useEffect(() => {
    if (typeof window === 'undefined') return

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setPhase('done')
      return
    }

    try {
      if (window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1') {
        setPhase('done')
        return
      }
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1')
    } catch {
      // Ambientes com storage restrito ainda podem exibir a transição uma vez
    }

    setPhase('visible')

    const exitTimer = window.setTimeout(() => {
      setPhase('exiting')
    }, HOLD_DURATION_MS)

    const doneTimer = window.setTimeout(() => {
      setPhase('done')
    }, TOTAL_DURATION_MS)

    return () => {
      window.clearTimeout(exitTimer)
      window.clearTimeout(doneTimer)
    }
  }, [])

  if (phase === 'idle' || phase === 'done') return null

  return (
    <div
      aria-hidden="true"
      className={[
        'pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-carbon',
        'transition-[opacity,transform] duration-cx-ui ease-cx-out',
        phase === 'exiting' ? 'scale-[1.015] opacity-0' : 'scale-100 opacity-100',
      ].join(' ')}
    >
      <div className="flex items-center gap-3.5">
        <span className="inline-flex h-[26px] items-end gap-[4px]">
          <span className="cx-intro-bar cx-intro-bar-1 h-[12px] w-[5px] rounded-[2px] bg-gold" />
          <span className="cx-intro-bar cx-intro-bar-2 h-[18px] w-[5px] rounded-[2px] bg-gold" />
          <span className="cx-intro-bar cx-intro-bar-3 h-[26px] w-[5px] rounded-[2px] bg-gold" />
        </span>

        <span className="cx-intro-word font-display text-[22px] font-bold tracking-[-0.025em] text-pure">
          Cockpit
        </span>
      </div>
    </div>
  )
}
