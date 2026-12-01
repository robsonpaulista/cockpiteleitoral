import type { PainelCidadeDetalhe, PainelCidadeMunicipioOpcao } from '@/lib/painel-cidade'

export type PainelCidadeListaResponse = {
  municipios: PainelCidadeMunicipioOpcao[]
  error?: string
}

export type PainelCidadeDetalheResponse = PainelCidadeDetalhe & {
  error?: string
}

export async function fetchMunicipiosPainel(): Promise<PainelCidadeMunicipioOpcao[]> {
  const res = await fetch('/api/painel-cidade', { cache: 'no-store' })
  const json = (await res.json()) as PainelCidadeListaResponse
  if (!res.ok) throw new Error(json.error || 'Erro ao listar municípios')
  return json.municipios
}

export async function fetchPainelCidade(municipio: string): Promise<PainelCidadeDetalhe> {
  const res = await fetch(`/api/painel-cidade?municipio=${encodeURIComponent(municipio)}`, {
    cache: 'no-store',
  })
  const json = (await res.json()) as PainelCidadeDetalheResponse
  if (!res.ok) throw new Error(json.error || 'Erro ao carregar painel da cidade')
  return json
}
