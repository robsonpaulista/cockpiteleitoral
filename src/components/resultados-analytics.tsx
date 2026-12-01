'use client'

import { formatarVotos2026 } from '@/lib/resultado-secao-2026'
import { ComparativoDonut, CORES_FAIXA_DONUT } from '@/components/comparativo-donut'

type FatiaMunicipio = {
  id: string
  nome: string
  votos: number
  pct: number
}

type Props = {
  totalVotos: number
  topMunicipios: FatiaMunicipio[]
  outrosVotos: number
}

/** Donut de distribuição — bloco analítico da aba Resultados. */
export function ResultadosAnalytics({
  totalVotos,
  topMunicipios,
  outrosVotos,
}: Props) {
  const fatias = [
    ...topMunicipios.map((m, i) => ({
      id: m.id,
      rotulo: m.nome,
      valor: m.votos,
      cor: CORES_FAIXA_DONUT[Math.min(i + 1, CORES_FAIXA_DONUT.length - 1)],
    })),
    ...(outrosVotos > 0
      ? [
          {
            id: 'outros',
            rotulo: 'Outros',
            valor: outrosVotos,
            cor: CORES_FAIXA_DONUT[0],
          },
        ]
      : []),
  ]

  return (
    <section className="rounded-2xl border border-graphite/8 bg-white p-4 shadow-ck sm:p-5">
      <h3 className="text-[14px] font-bold tracking-tight text-graphite">
        Distribuição por município
      </h3>
      <p className="text-[12px] text-ck-muted">Top municípios no total de votos</p>
      <div className="mt-3 max-w-xl">
        <ComparativoDonut
          size={152}
          centro={formatarVotos2026(totalVotos)}
          subcentro="votos"
          fatias={fatias}
        />
      </div>
    </section>
  )
}
