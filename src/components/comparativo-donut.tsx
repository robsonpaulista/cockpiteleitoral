'use client'

import { formatarVotos2026 } from '@/lib/resultado-secao-2026'

type Fatia = {
  id: string
  rotulo: string
  valor: number
  cor: string
}

type Props = {
  fatias: Fatia[]
  centro: string
  subcentro?: string
  size?: number
  ativoIds?: Set<string>
  onToggle?: (id: string) => void
}

/** Donut SVG simples (sem lib de charts) — fatias clicáveis. */
export function ComparativoDonut({
  fatias,
  centro,
  subcentro,
  size = 168,
  ativoIds,
  onToggle,
}: Props) {
  const total = fatias.reduce((s, f) => s + f.valor, 0)
  const r = size / 2
  const stroke = size * 0.14
  const radius = r - stroke / 2 - 2
  const circunferencia = 2 * Math.PI * radius

  let offset = 0
  const arcs =
    total <= 0
      ? []
      : fatias
          .filter((f) => f.valor > 0)
          .map((f) => {
            const len = (f.valor / total) * circunferencia
            const item = { ...f, dash: len, gap: circunferencia - len, offset }
            offset += len
            return item
          })

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={r}
            cy={r}
            r={radius}
            fill="none"
            stroke="#ECEEF0"
            strokeWidth={stroke}
          />
          {arcs.map((a) => {
            const ativo = !ativoIds || ativoIds.size === 0 || ativoIds.has(a.id)
            return (
              <circle
                key={a.id}
                cx={r}
                cy={r}
                r={radius}
                fill="none"
                stroke={a.cor}
                strokeWidth={stroke}
                strokeDasharray={`${a.dash} ${a.gap}`}
                strokeDashoffset={-a.offset}
                strokeLinecap="butt"
                opacity={ativo ? 1 : 0.28}
                className={onToggle ? 'cursor-pointer transition-opacity' : undefined}
                onClick={() => onToggle?.(a.id)}
              />
            )
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="text-[22px] font-bold tabular-nums leading-none text-graphite">{centro}</p>
          {subcentro ? <p className="mt-1 text-[11px] font-medium text-ck-muted">{subcentro}</p> : null}
        </div>
      </div>

      <ul className="w-full min-w-0 space-y-1.5">
        {fatias.map((f) => {
          const ativo = !ativoIds || ativoIds.size === 0 || ativoIds.has(f.id)
          return (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => onToggle?.(f.id)}
                className={`flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-[12px] transition ${
                  ativo ? 'bg-transparent' : 'opacity-40'
                } hover:bg-[#f5f6f7]`}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: f.cor }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate text-ck-muted">{f.rotulo}</span>
                <span className="font-bold tabular-nums text-graphite">
                  {formatarVotos2026(f.valor)}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Escala amarelo→grafite para faixas de diferença (mockup COCKPIT). */
export const CORES_FAIXA_DONUT = [
  '#D8DADC',
  '#FFE9A3',
  '#F2B900',
  '#E0A800',
  '#C99200',
  '#8A6A00',
  '#242629',
] as const
