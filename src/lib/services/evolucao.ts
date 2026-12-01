export type MatchAnoResumo = {
  score: number
  motivo: 'urna' | 'civil' | 'parcial'
  candidato: {
    urna: string
    numero: string
    cargo: string
    sq: string
    totalVotos: number
  }
}

export type EvolucaoCompararResponse = {
  candidato2026: {
    id: string
    nome: string
    numero: string
    cargo: string
    partido?: string
    sq?: string
    urna?: string | null
    nomeCivil?: string | null
    totalVotos: number
  }
  match2022: MatchAnoResumo | null
  match2024: MatchAnoResumo | null
  /** @deprecated use match2022 */
  match: MatchAnoResumo | null
  municipios: {
    codigo: string
    nome: string
    votos2022: number
    votos2024: number
    votos2026: number
    delta: number
    pct: number | null
    delta2024: number
    pct2024: number | null
  }[]
  meta2022: {
    ano: number
    uf: string
    fonte: string
    geradoEm: string
  }
  meta2024: {
    ano: number
    uf: string
    fonte: string
    geradoEm: string
  }
  error?: string
}

export async function fetchEvolucaoComparar(candidatoId: string): Promise<EvolucaoCompararResponse> {
  const res = await fetch(`/api/evolucao/comparar?id=${encodeURIComponent(candidatoId)}`, {
    cache: 'no-store',
  })
  const json = (await res.json()) as EvolucaoCompararResponse
  if (!res.ok) throw new Error(json.error || 'Erro ao carregar evolução')
  return json
}
