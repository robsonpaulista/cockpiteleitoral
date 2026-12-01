'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ArrowLeftRight, BarChart3, LineChart, MapPin, type LucideIcon } from 'lucide-react'

const AUTOPLAY_MS = 5200
const BAR_DELAY_MS = 60

type FeatureId = 'resultados' | 'comparativos' | 'evolucao' | 'painel'

type Feature = {
  id: FeatureId
  icon: LucideIcon
  number: string
  title: string
  text: string
}

const FEATURES: Feature[] = [
  {
    id: 'resultados',
    icon: BarChart3,
    number: '01 / RESULTADOS',
    title: 'Por cidade, bairro e seção',
    text: 'Consulte votos por cargo e território, com drill-down até a seção eleitoral.',
  },
  {
    id: 'comparativos',
    icon: ArrowLeftRight,
    number: '02 / COMPARATIVOS',
    title: 'Comparativo de candidatos',
    text: 'Diferença real seção a seção, vantagem, empates e recortes no mesmo filtro.',
  },
  {
    id: 'evolucao',
    icon: LineChart,
    number: '03 / EVOLUÇÃO',
    title: 'Evolução por candidato',
    text: 'Trajetória 2022 → 2024 → 2026, município a município, com altas e quedas.',
  },
  {
    id: 'painel',
    icon: MapPin,
    number: '04 / PAINEL CIDADE',
    title: 'Painel eleitoral da cidade',
    text: 'Federal, estadual, prefeito, vereador e votação por partido no município.',
  },
]

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function MiniResultados({ active }: { active: boolean }) {
  const rows = [
    { label: 'Capital', pct: 88 },
    { label: 'Interior', pct: 54 },
    { label: 'Litoral', pct: 41 },
  ]
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-1.5">
        {[
          { l: 'Votos', v: '184k' },
          { l: 'Mun.', v: '224' },
          { l: 'Seções', v: '8,1k' },
        ].map((k) => (
          <div key={k.l} className="rounded-lg bg-[#f0f1f3] px-1.5 py-1.5">
            <p className="text-[8px] font-semibold uppercase tracking-wide text-ck-muted">{k.l}</p>
            <p className="text-[12px] font-extrabold tabular-nums text-graphite">{k.v}</p>
          </div>
        ))}
      </div>
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.label}>
            <div className="mb-0.5 flex justify-between text-[9px] text-ck-muted">
              <span>{r.label}</span>
              <span className="tabular-nums font-semibold">{r.pct}%</span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-[#eceef0]">
              <div
                className="h-full rounded-full bg-yellow transition-[width] duration-1000 ease-out"
                style={{ width: active ? `${r.pct}%` : '0%' }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function MiniComparativos({ active }: { active: boolean }) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1.5">
        <div className="rounded-lg bg-[#f0f1f3] px-2 py-1.5">
          <p className="text-[8px] font-semibold uppercase text-ck-muted">Cand. A</p>
          <p className="text-[13px] font-extrabold tabular-nums text-graphite">6.420</p>
        </div>
        <div className="rounded-lg bg-[#f0f1f3] px-2 py-1.5">
          <p className="text-[8px] font-semibold uppercase text-ck-muted">Cand. B</p>
          <p className="text-[13px] font-extrabold tabular-nums text-graphite">5.180</p>
        </div>
      </div>
      <div className="rounded-lg border border-graphite/8 p-2">
        <p className="text-[10px] font-bold text-graphite">A à frente · +1.240</p>
        <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-yellow">
          <span
            className="h-full bg-graphite transition-[width] duration-1000 ease-out"
            style={{ width: active ? '55%' : '0%' }}
          />
        </div>
        <div className="mt-1.5 flex justify-between text-[9px] text-ck-muted">
          <span>55%</span>
          <span>45%</span>
        </div>
      </div>
    </div>
  )
}

function MiniEvolucao({ active }: { active: boolean }) {
  const years = [
    { y: '2022', h: 38 },
    { y: '2024', h: 58 },
    { y: '2026', h: 82 },
  ]
  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-2 rounded-lg border border-graphite/8 px-2 pb-1.5 pt-3">
        {years.map((item) => (
          <div key={item.y} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-[52px] w-full items-end justify-center">
              <div
                className="w-[70%] rounded-t-md bg-yellow transition-[height] duration-1000 ease-out"
                style={{ height: active ? `${item.h}%` : '0%' }}
              />
            </div>
            <span className="text-[9px] font-bold text-ck-muted">{item.y}</span>
          </div>
        ))}
      </div>
      <p className="rounded-lg bg-[#f0f1f3] px-2 py-1.5 text-[10px] font-semibold text-graphite">
        Δ 2024→2026 · <span className="text-emerald-700">+24%</span>
      </p>
    </div>
  )
}

function DemoAvatar({
  initials,
  tone,
  size = 'md',
  active,
  delayMs,
}: {
  initials: string
  tone: 'yellow' | 'graphite' | 'muted'
  size?: 'sm' | 'md'
  active: boolean
  delayMs: number
}) {
  const dim = size === 'sm' ? 'h-6 w-6 text-[8px]' : 'h-8 w-8 text-[10px]'
  const bg =
    tone === 'yellow'
      ? 'bg-yellow text-graphite'
      : tone === 'graphite'
        ? 'bg-graphite text-white'
        : 'bg-[#e4e6e9] text-ck-muted'
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-extrabold transition duration-500 ease-out ${dim} ${bg}`}
      style={{
        opacity: active ? 1 : 0,
        transform: active ? 'scale(1) translateY(0)' : 'scale(0.7) translateY(6px)',
        transitionDelay: active ? `${delayMs}ms` : '0ms',
      }}
    >
      {initials}
    </span>
  )
}

function MiniPainel({ active }: { active: boolean }) {
  const vereadores = [
    { ini: 'AS', tone: 'graphite' as const },
    { ini: 'MR', tone: 'muted' as const },
    { ini: 'JL', tone: 'graphite' as const },
    { ini: 'CF', tone: 'muted' as const },
  ]
  const deputados = [
    { ini: 'RP', cargo: 'Dep. Fed.' },
    { ini: 'TN', cargo: 'Dep. Est.' },
  ]

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 rounded-lg border border-graphite/8 bg-white px-2 py-1.5">
        <DemoAvatar initials="PC" tone="yellow" active={active} delayMs={40} />
        <div className="min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-wide text-[#BD9200]">
            Prefeito eleito
          </p>
          <p
            className="truncate text-[11px] font-semibold text-graphite transition duration-500"
            style={{
              opacity: active ? 1 : 0,
              transitionDelay: active ? '80ms' : '0ms',
            }}
          >
            P. Costa · PT
          </p>
        </div>
      </div>

      <div>
        <p className="mb-1 text-[8px] font-bold uppercase tracking-wide text-ck-muted">
          Vereadores eleitos
        </p>
        <div className="flex items-center gap-1">
          {vereadores.map((v, i) => (
            <DemoAvatar
              key={v.ini}
              initials={v.ini}
              tone={v.tone}
              size="sm"
              active={active}
              delayMs={120 + i * 70}
            />
          ))}
          <span
            className="ml-0.5 text-[9px] font-bold text-ck-muted transition duration-500"
            style={{
              opacity: active ? 1 : 0,
              transitionDelay: active ? '400ms' : '0ms',
            }}
          >
            +9
          </span>
        </div>
      </div>

      <div>
        <p className="mb-1 text-[8px] font-bold uppercase tracking-wide text-ck-muted">
          Deputados votados na cidade
        </p>
        <div className="flex gap-1.5">
          {deputados.map((d, i) => (
            <div
              key={d.ini}
              className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg bg-[#f0f1f3] px-1.5 py-1"
            >
              <DemoAvatar
                initials={d.ini}
                tone="graphite"
                size="sm"
                active={active}
                delayMs={280 + i * 90}
              />
              <span
                className="truncate text-[9px] font-semibold text-graphite transition duration-500"
                style={{
                  opacity: active ? 1 : 0,
                  transitionDelay: active ? `${320 + i * 90}ms` : '0ms',
                }}
              >
                {d.cargo}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function FeaturePreview({ id, active }: { id: FeatureId; active: boolean }) {
  switch (id) {
    case 'resultados':
      return <MiniResultados active={active} />
    case 'comparativos':
      return <MiniComparativos active={active} />
    case 'evolucao':
      return <MiniEvolucao active={active} />
    case 'painel':
      return <MiniPainel active={active} />
  }
}

export function InteractiveFeatureCards() {
  const baseId = useId()
  const [index, setIndex] = useState(0)
  const [animateOn, setAnimateOn] = useState(false)
  const manualPauseUntil = useRef(0)

  function select(i: number, manual = false) {
    setIndex(i)
    setAnimateOn(false)
    if (manual) manualPauseUntil.current = Date.now() + AUTOPLAY_MS * 2
  }

  useEffect(() => {
    const t = window.setTimeout(() => setAnimateOn(true), BAR_DELAY_MS)
    return () => window.clearTimeout(t)
  }, [index])

  useEffect(() => {
    if (prefersReducedMotion()) {
      setAnimateOn(true)
      return
    }
    const timer = window.setInterval(() => {
      if (document.hidden) return
      if (Date.now() < manualPauseUntil.current) return
      setIndex((prev) => (prev + 1) % FEATURES.length)
      setAnimateOn(false)
    }, AUTOPLAY_MS)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div
      role="tablist"
      aria-label="Funcionalidades do COCKPIT"
      className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {FEATURES.map((feature, i) => {
        const Icon = feature.icon
        const selected = i === index
        const barsActive = selected && animateOn

        return (
          <button
            key={feature.id}
            type="button"
            role="tab"
            id={`${baseId}-tab-${feature.id}`}
            aria-selected={selected}
            aria-controls={`${baseId}-panel-${feature.id}`}
            onClick={() => select(i, true)}
            onMouseEnter={() => {
              if (prefersReducedMotion()) return
              select(i, true)
            }}
            className={`group relative flex h-full flex-col overflow-hidden rounded-[22px] border p-5 text-left transition duration-300 sm:p-6 ${
              selected
                ? 'border-graphite/20 bg-white shadow-[0_18px_40px_-20px_rgba(36,38,41,0.22)] ring-1 ring-graphite/10 -translate-y-1'
                : 'border-graphite/10 bg-white/80 shadow-ck hover:-translate-y-1 hover:bg-white hover:shadow-[0_18px_40px_-20px_rgba(36,38,41,0.18)]'
            }`}
          >
            <span
              aria-hidden
              className={`absolute inset-x-0 top-0 h-0.5 origin-left bg-yellow transition duration-300 ${
                selected ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
              }`}
            />

            <p
              className={`text-[11px] font-bold tracking-wide ${
                selected ? 'text-[#BD9200]' : 'text-[#BD9200]/90'
              }`}
            >
              {feature.number}
            </p>

            <div
              className={`mt-4 flex h-10 w-10 items-center justify-center rounded-2xl border transition ${
                selected
                  ? 'border-yellow/40 bg-yellow-soft'
                  : 'border-graphite/8 bg-[#f7f8f9] group-hover:border-graphite/15'
              }`}
            >
              <Icon
                className={`h-5 w-5 transition ${selected ? 'text-graphite' : 'text-graphite/80'}`}
                strokeWidth={1.75}
              />
            </div>

            <h3 className="mt-4 text-[15px] font-bold tracking-tight text-graphite sm:text-[16px]">
              {feature.title}
            </h3>
            <p className="mt-1.5 min-h-[3.6em] text-[12px] leading-relaxed text-ck-muted sm:text-[13px]">
              {feature.text}
            </p>

            <div
              id={`${baseId}-panel-${feature.id}`}
              role="tabpanel"
              aria-labelledby={`${baseId}-tab-${feature.id}`}
              className={`mt-4 rounded-[14px] border p-2.5 transition ${
                selected
                  ? 'border-graphite/12 bg-[#fafbfc]'
                  : 'border-graphite/6 bg-[#f7f8f9]/70'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[8px] font-bold uppercase tracking-[0.12em] text-ck-muted">
                  COCKPIT · demo
                </span>
                <span
                  className={`h-1.5 w-1.5 rounded-full transition ${
                    selected ? 'bg-yellow' : 'bg-graphite/20'
                  }`}
                />
              </div>
              <FeaturePreview id={feature.id} active={barsActive} />
            </div>
          </button>
        )
      })}
    </div>
  )
}
