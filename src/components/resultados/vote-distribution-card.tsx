'use client'

import { ChevronRight, MapPin } from 'lucide-react'
import { formatarPct2026, formatarVotos2026 } from '@/lib/resultado-secao-2026'
import { formatarNomeTerritorio } from '@/lib/resultados-format'
import { Card } from '@/components/ui'

export interface TopMunicipioItem {
  codigo: string
  nome: string
  votos: number
  pct: number
}

interface VoteDistributionCardProps {
  totalVotos: number
  topMunicipios: TopMunicipioItem[]
  outrosVotos: number
  outrosQuantidade: number
  onSelecionarMunicipio: (codigo: string) => void
  onVerRankingCompleto: () => void
}

export function VoteDistributionCard({
  totalVotos,
  topMunicipios,
  outrosVotos,
  outrosQuantidade,
  onSelecionarMunicipio,
  onVerRankingCompleto,
}: VoteDistributionCardProps) {
  const lider = topMunicipios[0] ?? null
  const outrosPct = totalVotos > 0 ? (outrosVotos / totalVotos) * 100 : 0

  return (
    <Card padding="md" className="sm:p-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-[18px] items-end gap-[2.5px]" aria-hidden="true">
            <span className="h-[8px] w-[3.5px] rounded-[1.5px] bg-gold" />
            <span className="h-[13px] w-[3.5px] rounded-[1.5px] bg-gold" />
            <span className="h-[18px] w-[3.5px] rounded-[1.5px] bg-gold" />
          </span>
          <h3 className="font-display text-[17px] font-bold tracking-[-0.02em] text-carbon sm:text-[18px]">
            Distribuição dos votos
          </h3>
        </div>

        {totalVotos > 0 ? (
          <button
            type="button"
            onClick={onVerRankingCompleto}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-0.5 font-ui text-[13px] font-semibold text-gold-text transition-colors duration-cx-micro hover:text-carbon focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Ver ranking
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {totalVotos === 0 || !lider ? (
        <p className="mt-3 font-ui text-[14px] text-cx-slate">
          Não foram registrados votos para este candidato na base consultada.
        </p>
      ) : (
        <>
          {/* Síntese factual calculada dinamicamente */}
          <p className="mt-2.5 font-ui text-[14.5px] leading-[1.5] text-cx-slate">
            <span className="font-semibold text-carbon">
              {formatarNomeTerritorio(lider.nome)}
            </span>{' '}
            concentra{' '}
            <span className="font-semibold text-carbon cx-tabular">
              {formatarPct2026(lider.pct)}
            </span>{' '}
            dos votos registrados para o candidato.
          </p>

          {/* Barra horizontal única de concentração (sem rosca redundante) */}
          <div className="mt-4 flex items-center gap-3">
            <div
              className="h-3 flex-1 overflow-hidden rounded-full bg-cloud"
              role="img"
              aria-label={`${formatarNomeTerritorio(lider.nome)} concentra ${formatarPct2026(lider.pct)} dos votos do candidato`}
            >
              <div
                className="h-full rounded-full bg-gold transition-[width] duration-cx-ui ease-cx-out"
                style={{ width: `${Math.min(100, Math.max(3, lider.pct))}%` }}
              />
            </div>
            <span className="shrink-0 font-display text-[14px] font-bold text-carbon cx-tabular">
              {formatarPct2026(lider.pct)}
            </span>
          </div>

          {/* Prévia dos principais municípios + agrupamento dos demais */}
          <ul className="mt-4 divide-y divide-mist/70">
            {topMunicipios.map((item) => (
              <li key={item.codigo}>
                <button
                  type="button"
                  onClick={() => onSelecionarMunicipio(item.codigo)}
                  className="group flex min-h-[46px] w-full items-center justify-between gap-3 py-2 text-left transition-colors duration-cx-press hover:bg-cloud/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-cx-slate transition-colors group-hover:text-carbon"
                      aria-hidden="true"
                    />
                    <span className="truncate font-ui text-[14px] font-medium text-carbon">
                      {formatarNomeTerritorio(item.nome)}
                    </span>
                  </span>

                  <span className="flex shrink-0 items-baseline gap-3 cx-tabular">
                    <span className="font-ui text-[14px] font-semibold text-carbon">
                      {formatarVotos2026(item.votos)}
                      <span className="ml-1 text-[12px] font-normal text-cx-slate">votos</span>
                    </span>
                    <span className="w-[52px] text-right font-ui text-[12.5px] font-medium text-cx-slate">
                      {formatarPct2026(item.pct)}
                    </span>
                  </span>
                </button>
              </li>
            ))}

            {outrosQuantidade > 0 && outrosVotos > 0 ? (
              <li>
                <button
                  type="button"
                  onClick={onVerRankingCompleto}
                  className="group flex min-h-[46px] w-full items-center justify-between gap-3 py-2 text-left transition-colors duration-cx-press hover:bg-cloud/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <MapPin className="h-4 w-4 shrink-0 text-cx-slate/70" aria-hidden="true" />
                    <span className="truncate font-ui text-[14px] text-cx-slate group-hover:text-carbon">
                      Outros ({outrosQuantidade}{' '}
                      {outrosQuantidade === 1 ? 'município' : 'municípios'})
                    </span>
                  </span>

                  <span className="flex shrink-0 items-baseline gap-3 cx-tabular">
                    <span className="font-ui text-[14px] font-semibold text-carbon">
                      {formatarVotos2026(outrosVotos)}
                      <span className="ml-1 text-[12px] font-normal text-cx-slate">votos</span>
                    </span>
                    <span className="w-[52px] text-right font-ui text-[12.5px] font-medium text-cx-slate">
                      {formatarPct2026(outrosPct)}
                    </span>
                  </span>
                </button>
              </li>
            ) : null}
          </ul>

          <p className="mt-3 font-ui text-[11.5px] text-cx-slate/85">
            Percentuais calculados sobre o total de votos recebidos pelo candidato.
          </p>
        </>
      )}
    </Card>
  )
}
