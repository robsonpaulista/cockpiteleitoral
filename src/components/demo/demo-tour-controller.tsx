'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { DemoTour } from '@/components/demo/demo-tour'
import {
  DEMO_START_EVENT,
  DEMO_STEPS,
  markDemoSeen,
} from '@/components/demo/demo-steps'

interface SpotlightRect {
  top: number
  left: number
  width: number
  height: number
}

function resolveTargetElement(target: string): HTMLElement | null {
  if (typeof document === 'undefined') return null
  if (target === 'intro' || target === 'outro') return null
  return document.querySelector<HTMLElement>(`[data-demo-target="${target}"]`)
}

function measureElement(el: HTMLElement): SpotlightRect {
  const box = el.getBoundingClientRect()
  return {
    top: Math.max(4, box.top - 6),
    left: Math.max(4, box.left - 6),
    width: Math.min(window.innerWidth - 8, box.width + 12),
    height: Math.min(window.innerHeight - 8, box.height + 12),
  }
}

export function DemoTourController() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [stepIndex, setStepIndex] = useState<number>(0)
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(null)
  const [targetReady, setTargetReady] = useState<boolean>(true)

  const closeDemo = useCallback(() => {
    const concluded = stepIndex >= DEMO_STEPS.length - 1
    setIsOpen(false)
    setSpotlightRect(null)
    setTargetReady(true)
    markDemoSeen()

    if (concluded) {
      router.replace('/app')
      return
    }

    if (searchParams.get('demo') === '1') {
      const params = new URLSearchParams(searchParams.toString())
      params.delete('demo')
      const query = params.toString()
      router.replace(query ? `${pathname}?${query}` : pathname)
    }
  }, [pathname, router, searchParams, stepIndex])

  const openDemo = useCallback(
    (startIndex = 0) => {
      setStepIndex(startIndex)
      setIsOpen(true)
      setSpotlightRect(null)

      const step = DEMO_STEPS[startIndex]
      if (step?.route && step.route !== pathname) {
        setTargetReady(false)
        router.push(`${step.route}?demo=1`)
        return
      }

      if (!pathname.includes('demo=') && searchParams.get('demo') !== '1') {
        const base = step?.route || pathname || '/app'
        router.replace(`${base}?demo=1`)
      }
    },
    [pathname, router, searchParams],
  )

  useEffect(() => {
    function onStart() {
      openDemo(0)
    }
    window.addEventListener(DEMO_START_EVENT, onStart)
    return () => window.removeEventListener(DEMO_START_EVENT, onStart)
  }, [openDemo])

  useEffect(() => {
    if (searchParams.get('demo') === '1' && !isOpen) {
      setIsOpen(true)
    }
  }, [searchParams, isOpen])

  const goToStep = useCallback(
    (nextIndex: number) => {
      const bounded = Math.max(0, Math.min(DEMO_STEPS.length - 1, nextIndex))
      const step = DEMO_STEPS[bounded]
      if (!step) return

      setStepIndex(bounded)
      setSpotlightRect(null)

      if (step.route && step.route !== pathname) {
        setTargetReady(false)
        router.push(`${step.route}?demo=1`)
        return
      }

      if (step.target === 'intro' || step.target === 'outro') {
        setTargetReady(true)
      }
    },
    [pathname, router],
  )

  useEffect(() => {
    if (!isOpen) return

    const step = DEMO_STEPS[stepIndex]
    if (!step) return

    if (step.target === 'intro' || step.target === 'outro') {
      setSpotlightRect(null)
      setTargetReady(true)
      return
    }

    if (step.route && step.route !== pathname) {
      setTargetReady(false)
      return
    }

    let cancelled = false
    let tries = 0
    let rafId = 0
    let timeoutId = 0

    const sync = () => {
      if (cancelled) return
      const el = resolveTargetElement(step.target)
      if (!el) {
        setTargetReady(false)
        setSpotlightRect(null)
        if (tries < 40) {
          tries += 1
          timeoutId = window.setTimeout(() => {
            rafId = window.requestAnimationFrame(sync)
          }, 80)
        }
        return
      }

      el.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest',
      })
      setSpotlightRect(measureElement(el))
      setTargetReady(true)
    }

    rafId = window.requestAnimationFrame(sync)

    function handleViewportChange() {
      const el = resolveTargetElement(step.target)
      if (el) setSpotlightRect(measureElement(el))
    }

    window.addEventListener('resize', handleViewportChange)
    window.addEventListener('scroll', handleViewportChange, true)

    return () => {
      cancelled = true
      window.cancelAnimationFrame(rafId)
      window.clearTimeout(timeoutId)
      window.removeEventListener('resize', handleViewportChange)
      window.removeEventListener('scroll', handleViewportChange, true)
    }
  }, [isOpen, stepIndex, pathname])

  return (
    <DemoTour
      isOpen={isOpen}
      steps={DEMO_STEPS}
      currentStepIndex={stepIndex}
      spotlightRect={spotlightRect}
      targetReady={targetReady}
      onStepChange={goToStep}
      onClose={closeDemo}
    />
  )
}
