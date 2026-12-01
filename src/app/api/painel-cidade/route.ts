import { NextRequest, NextResponse } from 'next/server'
import {
  carregarPainelCidade,
  listarMunicipiosPainel,
} from '@/lib/services/painel-cidade-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const municipio = req.nextUrl.searchParams.get('municipio')?.trim() ?? ''

  try {
    if (!municipio) {
      const municipios = await listarMunicipiosPainel()
      return NextResponse.json({ municipios })
    }

    const detalhe = await carregarPainelCidade(municipio)
    if (!detalhe) {
      return NextResponse.json({ error: 'Município não encontrado' }, { status: 404 })
    }
    return NextResponse.json(detalhe)
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Falha ao carregar painel por cidade'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
