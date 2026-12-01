'use client'

import Link from 'next/link'
import { ArrowRight, Layers } from 'lucide-react'
import { recordRecentConsultation } from '@/lib/services/user-activity-store'

interface Cenario2026CardProps {
  userId?: string | null
}

interface CardNode {
  x: number
  y: number
  r: number
  focal?: boolean
}

const CARD_NODES: ReadonlyArray<CardNode> = [
  { x: 226, y: 112, r: 2.3 },
  { x: 262, y: 54, r: 2.6 },
  { x: 298, y: 76, r: 4.1, focal: true },
  { x: 334, y: 34, r: 2.8 },
  { x: 350, y: 102, r: 2.4 },
  { x: 374, y: 60, r: 2.2 },
]

const CARD_EDGES: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1, 0.25],
  [0, 2, 0.35],
  [1, 2, 0.44],
  [2, 3, 0.42],
  [2, 4, 0.38],
  [2, 5, 0.32],
  [3, 5, 0.28],
  [4, 5, 0.3],
]

function TerritorialCardBackdrop() {
  const waves = Array.from({ length: 12 }, (_, idx) => {
    const u = idx / 11
    const yStart = 148 - u * 44
    const yMid1 = 112 + Math.sin(u * Math.PI) * 20 - u * 24
    const yMid2 = 86 - u * 34
    const yEnd = 42 - u * 26
    const crest = Math.sin(u * Math.PI)
    return {
      d: `M 140 ${yStart.toFixed(1)} C 210 ${yMid1.toFixed(1)}, 285 ${yMid2.toFixed(1)}, 404 ${yEnd.toFixed(1)}`,
      opacity: Number((0.12 + crest * 0.36).toFixed(3)),
      gap: Number((3.6 + (idx % 3) * 1.1).toFixed(1)),
      offset: Number(((idx * 2.1) % 9).toFixed(1)),
    }
  })

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 168"
      fill="none"
      preserveAspectRatio="xMaxYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        {/* Área esquerda profundamente limpa para legibilidade do texto */}
        <linearGradient id="cx-card-left-scrim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#18191B" stopOpacity="1" />
          <stop offset="48%" stopColor="#18191B" stopOpacity="0.92" />
          <stop offset="78%" stopColor="#18191B" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0" />
        </linearGradient>

        <radialGradient id="cx-card-right-glow" cx="76%" cy="46%" r="44%">
          <stop offset="0%" stopColor="#F2B900" stopOpacity="0.24" />
          <stop offset="55%" stopColor="#F2B900" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="cx-card-focal" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF0B3" stopOpacity="0.9" />
          <stop offset="32%" stopColor="#F2B900" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#F2B900" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="400" height="168" fill="url(#cx-card-right-glow)" />

      {/* Contornos territoriais abstratos em partículas */}
      {waves.map((w, idx) => (
        <path
          key={idx}
          d={w.d}
          stroke="#F2B900"
          strokeWidth="1.05"
          strokeLinecap="round"
          strokeDasharray={`0.9 ${w.gap}`}
          strokeDashoffset={w.offset}
          strokeOpacity={w.opacity}
        />
      ))}

      {/* Conexões geográficas sutis à direita */}
      {CARD_EDGES.map(([a, b, op]) => (
        <line
          key={`${a}-${b}`}
          x1={CARD_NODES[a].x}
          y1={CARD_NODES[a].y}
          x2={CARD_NODES[b].x}
          y2={CARD_NODES[b].y}
          stroke="#F2B900"
          strokeOpacity={op}
          strokeWidth="0.9"
        />
      ))}

      {/* Nó focal + anéis discretos */}
      <circle cx="298" cy="76" r="34" fill="url(#cx-card-focal)" />
      <circle
        cx="298"
        cy="76"
        r="22"
        stroke="#F2B900"
        strokeOpacity="0.22"
        strokeWidth="0.8"
      />
      <circle
        cx="298"
        cy="76"
        r="13"
        stroke="#F2B900"
        strokeOpacity="0.45"
        strokeWidth="0.85"
      />

      {CARD_NODES.map((n, idx) => (
        <circle
          key={idx}
          cx={n.x}
          cy={n.y}
          r={n.r}
          fill={n.focal ? '#FFF0B3' : '#F2B900'}
          fillOpacity={n.focal ? 1 : 0.85}
        />
      ))}

      {/* Proteção de contraste no lado esquerdo */}
      <rect width="400" height="168" fill="url(#cx-card-left-scrim)" />
    </svg>
  )
}

export function Cenario2026Card({ userId }: Cenario2026CardProps) {
  function handleClick() {
    recordRecentConsultation(userId, {
      id: 'mod:cenario-2026',
      module: 'resultados',
      title: 'Cenário 2026',
      context: 'Resultados eleitorais por município',
      href: '/app/resultados',
    })
  }

  return (
    <Link
      href="/app/resultados"
      onClick={handleClick}
      className="group relative block overflow-hidden rounded-[20px] bg-carbon p-5 text-pure shadow-[0_10px_28px_-14px_rgba(24,25,27,0.45)] transition-transform duration-cx-press ease-cx-out active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cloud sm:p-6"
    >
      <TerritorialCardBackdrop />

      <div className="relative z-10 flex min-h-[136px] flex-col justify-between gap-4">
        {/* Eyebrow + ícone */}
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-gold/25 bg-gold/15 text-gold">
            <Layers className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-ui text-[13px] font-medium text-white/85">
            Destaque do momento
          </span>
        </div>

        {/* Título, descrição e CTA circular dourado */}
        <div className="flex items-end justify-between gap-4">
          <div className="max-w-[260px] sm:max-w-[300px]">
            <h2 className="font-display text-[22px] font-bold leading-[1.15] tracking-[-0.025em] text-pure sm:text-[24px]">
              Cenário 2026
            </h2>
            <p className="mt-1.5 font-ui text-[13.5px] leading-[1.45] text-cx-dark-muted sm:text-[14px]">
              Explore os resultados eleitorais e a distribuição dos votos por município.
            </p>
          </div>

          <span
            aria-hidden="true"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold text-carbon shadow-sm transition-transform duration-cx-micro ease-cx-out group-hover:translate-x-0.5 group-hover:bg-gold-hover"
          >
            <ArrowRight className="h-5 w-5" />
          </span>
        </div>
      </div>
    </Link>
  )
}
