'use client'

import { useEffect, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Presentation,
  X,
} from 'lucide-react'
import type { DemoStep } from '@/components/demo/demo-steps'

interface SpotlightRect {
  top: number
  left: number
  width: number
  height: number
}

interface DemoTourProps {
  isOpen: boolean
  steps: readonly DemoStep[]
  currentStepIndex: number
  spotlightRect: SpotlightRect | null
  targetReady: boolean
  onStepChange: (index: number) => void
  onClose: () => void
}

const AUTO_ADVANCE_SECONDS = 9

export function DemoTour({
  isOpen,
  steps,
  currentStepIndex,
  spotlightRect,
  targetReady,
  onStepChange,
  onClose,
}: DemoTourProps) {
  const [autoPlay, setAutoPlay] = useState<boolean>(false)
  const [countdown, setCountdown] = useState<number>(AUTO_ADVANCE_SECONDS)
  const [reduceMotion, setReduceMotion] = useState<boolean>(false)

  const step = steps[currentStepIndex] ?? null
  const total = steps.length
  const isLast = currentStepIndex >= total - 1
  const isIntro = step?.target === 'intro' || step?.target === 'outro'

  useEffect(() => {
    if (typeof window === 'undefined') return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduceMotion(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key === 'ArrowRight') {
        if (currentStepIndex < total - 1) onStepChange(currentStepIndex + 1)
        else onClose()
        return
      }
      if (event.key === 'ArrowLeft' && currentStepIndex > 0) {
        onStepChange(currentStepIndex - 1)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, currentStepIndex, total, onStepChange, onClose])

  useEffect(() => {
    if (!isOpen || !autoPlay || reduceMotion) {
      setCountdown(AUTO_ADVANCE_SECONDS)
      return
    }

    setCountdown(AUTO_ADVANCE_SECONDS)
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [isOpen, autoPlay, currentStepIndex, reduceMotion])

  useEffect(() => {
    if (!isOpen || !autoPlay || reduceMotion || countdown > 0) return
    if (!targetReady && !isIntro) return

    if (currentStepIndex < total - 1) onStepChange(currentStepIndex + 1)
    else setAutoPlay(false)
  }, [
    isOpen,
    autoPlay,
    reduceMotion,
    countdown,
    currentStepIndex,
    total,
    onStepChange,
    targetReady,
    isIntro,
  ])

  useEffect(() => {
    if (!isOpen) setAutoPlay(false)
  }, [isOpen])

  if (!isOpen || !step) return null

  const progressPct = Math.round(((currentStepIndex + 1) / total) * 100)
  const transitionClass = reduceMotion
    ? ''
    : 'transition-all duration-[180ms] ease-cx-out'

  const cardBody = (
    <div
      className={[
        'pointer-events-auto overflow-hidden border border-mist bg-pure shadow-[0_16px_48px_rgba(24,25,27,0.22)]',
        isIntro
          ? 'w-full max-w-[560px] rounded-[20px]'
          : 'w-[calc(100vw-1.5rem)] max-w-[420px] rounded-[18px]',
      ].join(' ')}
    >
      <div className="h-1 w-full bg-cloud">
        <div
          className={['h-full bg-gold', transitionClass].filter(Boolean).join(' ')}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="flex items-center justify-between gap-2 border-b border-mist/80 bg-cloud/60 px-4 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <Presentation className="h-3.5 w-3.5 shrink-0 text-gold-text" aria-hidden="true" />
          <span className="truncate font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-gold-text">
            Demo · {step.badge}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="font-ui text-[11.5px] text-cx-slate cx-tabular">
            {currentStepIndex + 1} / {total}
          </span>
          <button
            type="button"
            onClick={onClose}
            title="Encerrar apresentação (Esc)"
            aria-label="Encerrar apresentação"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-cx-slate transition-colors hover:bg-pure hover:text-carbon focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className={isIntro ? 'space-y-3 px-5 py-5 sm:px-6' : 'space-y-2 px-4 py-3.5 sm:px-5'}>
        <h3
          className={[
            'font-display font-bold tracking-[-0.02em] text-carbon',
            isIntro ? 'text-[18px] sm:text-[20px]' : 'text-[15px]',
          ].join(' ')}
        >
          {step.title}
        </h3>
        <p className="font-ui text-[13px] leading-relaxed text-cx-slate sm:text-[13.5px]">
          {step.description}
        </p>
        {step.highlights.length > 0 ? (
          <ul className="space-y-1.5 pt-0.5">
            {step.highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 font-ui text-[12px] leading-relaxed text-cx-slate sm:text-[12.5px]"
              >
                <span className="mt-[2px] font-bold text-gold-text" aria-hidden="true">
                  •
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {!isIntro && !targetReady ? (
          <p className="font-ui text-[12px] text-cx-slate">Preparando a tela…</p>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-mist/80 bg-cloud/40 px-4 py-2.5 sm:px-5">
        <button
          type="button"
          onClick={() => setAutoPlay((prev) => !prev)}
          disabled={reduceMotion}
          title={
            reduceMotion
              ? 'Avanço automático desativado por preferência de movimento reduzido'
              : autoPlay
                ? 'Pausar avanço automático'
                : 'Avançar passos automaticamente'
          }
          className={[
            'inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-2.5 font-ui text-[12px] font-semibold transition-colors',
            autoPlay
              ? 'border-gold/40 bg-gold-soft text-gold-text'
              : 'border-mist bg-pure text-cx-slate hover:text-carbon',
            reduceMotion ? 'cursor-not-allowed opacity-50' : '',
          ].join(' ')}
        >
          {autoPlay ? (
            <>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="cx-tabular">{countdown}s</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Auto</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentStepIndex === 0}
            onClick={() => onStepChange(currentStepIndex - 1)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-mist bg-pure px-2.5 font-ui text-[12px] font-semibold text-carbon transition-colors hover:bg-cloud disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Anterior
          </button>
          <button
            type="button"
            onClick={() => (isLast ? onClose() : onStepChange(currentStepIndex + 1))}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-gold px-3 font-ui text-[12px] font-bold text-carbon transition-colors hover:bg-gold-hover"
          >
            {isLast ? 'Concluir' : 'Próximo'}
            {!isLast ? <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /> : null}
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div
      className="fixed inset-0 z-[70] pointer-events-none"
      role="dialog"
      aria-modal={isIntro}
      aria-label="Apresentação guiada do Cockpit Eleitoral"
    >
      {isIntro ? (
        <div className="pointer-events-auto fixed inset-0 flex items-center justify-center bg-carbon/55 p-4 backdrop-blur-[2px]">
          {cardBody}
        </div>
      ) : (
        <>
          {spotlightRect ? (
            <div
              className={[
                'pointer-events-none fixed rounded-[14px] border-2 border-gold shadow-[0_0_0_9999px_rgba(24,25,27,0.52)]',
                transitionClass,
              ]
                .filter(Boolean)
                .join(' ')}
              style={{
                top: `${spotlightRect.top}px`,
                left: `${spotlightRect.left}px`,
                width: `${spotlightRect.width}px`,
                height: `${spotlightRect.height}px`,
              }}
            />
          ) : (
            <div className="pointer-events-none fixed inset-0 bg-carbon/35" />
          )}

          <div
            className="pointer-events-none fixed inset-x-0 bottom-0 z-[71] flex justify-center px-3"
            style={{
              paddingBottom: 'max(0.75rem, calc(env(safe-area-inset-bottom) + 4.25rem))',
            }}
          >
            {cardBody}
          </div>
        </>
      )}
    </div>
  )
}
