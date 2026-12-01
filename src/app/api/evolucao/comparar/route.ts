import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { carregarResultadoSecao2026 } from '@/lib/services/resultado-secao-2026-store'
import { carregarEvolucaoAno } from '@/lib/services/evolucao-ano-store'
import {
  compararMunicipiosEvolucao,
  encontrarMatchHistorico,
  resumoMatch,
} from '@/lib/evolucao-historica'
import { resumirMunicipios2026, secoesDoCandidato2026 } from '@/lib/resultado-secao-2026'
import { identidadeCandidato2026 } from '@/lib/services/candidatos-identidade-2026-store'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const id = request.nextUrl.searchParams.get('id')?.trim()
    if (!id) {
      return NextResponse.json({ error: 'Informe id do candidato 2026' }, { status: 400 })
    }

    const [payload2026, payload2022, payload2024] = await Promise.all([
      carregarResultadoSecao2026(),
      carregarEvolucaoAno(2022),
      carregarEvolucaoAno(2024),
    ])

    const candidato = payload2026.candidatos.find((c) => c.id === id)
    if (!candidato) {
      return NextResponse.json({ error: 'Candidato não encontrado' }, { status: 404 })
    }

    const identidade = await identidadeCandidato2026({
      sq: candidato.sq,
      cargo: candidato.cargo,
      numero: candidato.numero,
    })

    const alvo = {
      nome: candidato.nome,
      cargo: candidato.cargo,
      sq: candidato.sq ?? identidade?.sq,
      urna: identidade?.urna ?? candidato.nome,
      nomeCivil: identidade?.nome ?? null,
    }

    const match2022 = encontrarMatchHistorico(alvo, payload2022.candidatos)
    const match2024 = encontrarMatchHistorico(alvo, payload2024.candidatos)

    const secoes = secoesDoCandidato2026(payload2026, candidato)
    const munis2026 = resumirMunicipios2026(payload2026, secoes)
    const total2026 = munis2026.reduce((s, m) => s + m.votos, 0)

    const municipios = compararMunicipiosEvolucao(
      munis2026,
      match2022?.candidato.municipios ?? [],
      match2024?.candidato.municipios ?? [],
    )

    return NextResponse.json({
      candidato2026: {
        id: candidato.id,
        nome: candidato.nome,
        numero: candidato.numero,
        cargo: candidato.cargo,
        partido: candidato.partido,
        sq: candidato.sq ?? identidade?.sq,
        urna: identidade?.urna ?? candidato.nome,
        nomeCivil: identidade?.nome ?? null,
        totalVotos: total2026,
      },
      match2022: resumoMatch(match2022),
      match2024: resumoMatch(match2024),
      /** @deprecated prefer match2022 */
      match: resumoMatch(match2022),
      municipios,
      meta2022: payload2022.meta,
      meta2024: payload2024.meta,
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erro ao carregar evolução'
    const missing = /ENOENT|no such file/i.test(msg)
    return NextResponse.json(
      {
        error: missing
          ? 'Base histórica ausente. Rode: npm run build:evolucao'
          : msg,
      },
      { status: missing ? 503 : 500 },
    )
  }
}
