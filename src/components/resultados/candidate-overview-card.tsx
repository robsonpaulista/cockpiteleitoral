'use client'

import { Layers, MapPin, Users } from 'lucide-react'
import { CandidatoAvatar } from '@/components/candidato-avatar'
import { nomeProprio } from '@/lib/comparativo-ui'
import { formatarVotos2026 } from '@/lib/resultado-secao-2026'
import type { SituacaoFormatada, SituacaoTom } from '@/lib/resultados-format'

interface CandidateOverviewCardProps {
  nome: string
  numero: string
  partido?: string
  cargo: string
  sq?: string
  situacao: SituacaoFormatada | null
  votos: number
  municipiosComVoto: number
  totalMunicipios: number
  secoesComVoto: number
  mediaSecao: number
}

const SITUACAO_BADGE_CLASSES: Record<SituacaoTom, string> = {
  eleito: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
  suplente: 'border-gold/40 bg-gold/12 text-gold',
  'nao-eleito': 'border-white/15 bg-white/[0.08] text-cx-dark-muted',
}

function OverviewWaveBackdrop() {
  const waves = Array.from({ length: 12 }, (_, idx) => {
    const u = idx / 11
    const y0 = 132 - u * 40
    const y1 = 92 + Math.sin(u * Math.PI) * 20 - u * 22
    const y2 = 118 - u * 44
    const y3 = 38 - u * 28
    const crest = Math.sin(u * Math.PI)
    return {
      d: `M 160 ${y0.toFixed(1)} C 230 ${y1.toFixed(1)}, 305 ${y2.toFixed(1)}, 440 ${y3.toFixed(1)}`,
      opacity: Number((0.14 + crest * 0.4).toFixed(3)),
      gap: Number((3.4 + (idx % 3) * 1.0).toFixed(1)),
      offset: Number(((idx * 2.3) % 9).toFixed(1)),
    }
  })

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 440 160"
      fill="none"
      preserveAspectRatio="xMaxYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="cx-ov-scrim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#18191B" stopOpacity="1" />
          <stop offset="46%" stopColor="#18191B" stopOpacity="0.92" />
          <stop offset="76%" stopColor="#18191B" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0.06" />
        </linearGradient>

        <radialGradient id="cx-ov-glow" cx="84%" cy="32%" r="44%">
          <stop offset="0%" stopColor="#F2B900" stopOpacity="0.24" />
          <stop offset="55%" stopColor="#F2B900" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="440" height="160" fill="url(#cx-ov-glow)" />

      {waves.map((wave, idx) => (
        <path
          key={idx}
          d={wave.d}
          stroke="#F2B900"
          strokeWidth="1.05"
          strokeLinecap="round"
          strokeDasharray={`0.9 ${wave.gap}`}
          strokeDashoffset={wave.offset}
          strokeOpacity={wave.opacity}
        />
      ))}

      <rect width="440" height="160" fill="url(#cx-ov-scrim)" />
    </svg>
  )
}

export function CandidateOverviewCard({
  nome,
  numero,
  partido,
  cargo,
  sq,
  situacao,
  votos,
  municipiosComVoto,
  totalMunicipios,
  secoesComVoto,
  mediaSecao,
}: CandidateOverviewCardProps) {
  const nomeFormatado = nomeProprio(nome)
  const metaParts = [partido, `Nº ${numero}`, nomeProprio(cargo)].filter(Boolean)

  return (
    <section
      aria-label={`Resumo eleitoral de ${nomeFormatado}`}
      className="relative overflow-hidden rounded-[20px] bg-carbon p-5 text-pure shadow-[0_12px_32px_-16px_rgba(24,25,27,0.45)] sm:p-6"
    >
      <OverviewWaveBackdrop />

      <div className="relative z-10 space-y-5">
        {/* Identificação do candidato */}
        <div className="flex items-start gap-4">
          <div className="shrink-0">
            <CandidatoAvatar
              nome={nome}
              sq={sq}
              size="xl"
              className="rounded-[16px] ring-1 ring-white/15"
            />
          </div>

          <div className="min-w-0 flex-1 pt-0.5">
            <h2 className="font-display text-[21px] font-bold leading-[1.18] tracking-[-0.025em] text-pure sm:text-[24px]">
              {nomeFormatado}
            </h2>
            <p className="mt-1 font-ui text-[13.5px] text-cx-dark-muted cx-tabular">
              {metaParts.join(' · ')}
            </p>
            {situacao ? (
              <span
                className={[
                  'mt-2.5 inline-flex items-center rounded-full border px-3 py-0.5 font-ui text-[12px] font-semibold',
                  SITUACAO_BADGE_CLASSES[situacao.tom],
                ].join(' ')}
              >
                {situacao.rotulo}
              </span>
            ) : null}
          </div>
        </div>

        {/* Indicador principal + complementares agrupados no próprio card */}
        <div className="border-t border-white/[0.09] pt-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            {/* Total de votos — destaque principal */}
            <div className="flex items-baseline gap-2.5">
              <p className="font-display text-[32px] font-bold leading-none tracking-[-0.03em] text-gold cx-tabular sm:text-[38px]">
                {formatarVotos2026(votos)}
              </p>
              <span className="font-ui text-[13px] font-medium text-cx-dark-muted">
                votos recebidos
              </span>
            </div>

            {/* Indicadores complementares em grade compacta */}
            <div className="grid grid-cols-3 gap-2.5 border-t border-white/[0.07] pt-3.5 sm:gap-5 sm:border-t-0 sm:pt-0">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-pure">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                  <span className="truncate font-display text-[15px] font-bold cx-tabular sm:text-[16px]">
                    {formatarVotos2026(municipiosComVoto)}
                    {totalMunicipios > 0 ? (
                      <span className="font-ui text-[12px] font-normal text-cx-dark-muted">
                        /{formatarVotos2026(totalMunicipios)}
                      </span>
                    ) : null}
                  </span>
                </div>
                <p className="mt-0.5 font-ui text-[11px] leading-[1.3] text-cx-dark-muted">
                  Municípios com votos
                </p>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-pure">
                  <Layers className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                  <span className="truncate font-display text-[15px] font-bold cx-tabular sm:text-[16px]">
                    {formatarVotos2026(secoesComVoto)}
                  </span>
                </div>
                <p className="mt-0.5 font-ui text-[11px] leading-[1.3] text-cx-dark-muted">
                  Seções com votos
                </p>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-pure">
                  <Users className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                  <span className="truncate font-display text-[15px] font-bold cx-tabular sm:text-[16px]">
                    {formatarVotos2026(mediaSecao)}
                  </span>
                </div>
                <p className="mt-0.5 font-ui text-[11px] leading-[1.3] text-cx-dark-muted">
                  Votos por seção com voto
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
