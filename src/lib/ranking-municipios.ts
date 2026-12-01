import { normalizeSearchText } from '@/lib/services/busca-global-service'

export type RankingFilterMode = 'com-votos' | 'todos' | 'sem-votos'

export type RankingSortOption =
  | 'votos-desc'
  | 'votos-asc'
  | 'nome-asc'
  | 'cobertura-desc'
  | 'cobertura-asc'

export interface RankingMunicipioInput {
  codigo: string
  nome: string
  votos: number
  pctTotal: number
  secoes: number
  secoesComVoto: number
  semDados?: boolean
}

export interface RankedMunicipio extends RankingMunicipioInput {
  /** Posição original por votação (empates compartilham a mesma posição: 1, 2, 2, 4). Null quando sem votos ou sem dados. */
  posicaoOriginal: number | null
  /** Cobertura percentual de seções com voto (0..100). Null quando sem seções na base. */
  coberturaSecoesPct: number | null
}

export interface ConcentracaoResumo {
  quantidadeTop: number
  totalComVoto: number
  votosTop: number
  percentualTop: number
  liderNome: string | null
}

/**
 * Atribui posições originais determinísticas (Standard Competition Ranking: 1, 2, 2, 4)
 * ordenando por votos DESC e desempate alfabético em pt-BR.
 * A posição original nunca muda durante busca textual ou troca de ordenação.
 */
export function rankMunicipios(
  municipios: ReadonlyArray<RankingMunicipioInput>,
): RankedMunicipio[] {
  const ordenados = [...municipios].sort((a, b) => {
    const aSem = Boolean(a.semDados)
    const bSem = Boolean(b.semDados)
    if (aSem !== bSem) return aSem ? 1 : -1
    if (b.votos !== a.votos) return b.votos - a.votos
    return a.nome.localeCompare(b.nome, 'pt-BR')
  })

  let ultimaVotacao: number | null = null
  let ultimaPosicao = 0

  return ordenados.map((m, index) => {
    let posicaoOriginal: number | null = null
    if (!m.semDados && m.votos > 0) {
      if (ultimaVotacao !== null && m.votos === ultimaVotacao) {
        posicaoOriginal = ultimaPosicao
      } else {
        posicaoOriginal = index + 1
        ultimaPosicao = posicaoOriginal
        ultimaVotacao = m.votos
      }
    }

    const coberturaSecoesPct =
      !m.semDados && m.secoes > 0 ? (m.secoesComVoto / m.secoes) * 100 : null

    return {
      ...m,
      posicaoOriginal,
      coberturaSecoesPct,
    }
  })
}

/**
 * Calcula a concentração dos até 3 municípios mais votados sobre o total de votos da consulta.
 * Nunca recalcula com base em filtro de busca textual e protege contra divisão por zero.
 */
export function calcularConcentracaoTop3(
  ranked: ReadonlyArray<RankedMunicipio>,
  totalVotosCandidato: number,
): ConcentracaoResumo {
  const comVoto = ranked.filter((m) => !m.semDados && m.votos > 0)
  const top = comVoto.slice(0, 3)
  const votosTop = top.reduce((acc, m) => acc + m.votos, 0)
  const percentualTop = totalVotosCandidato > 0 ? (votosTop / totalVotosCandidato) * 100 : 0

  return {
    quantidadeTop: top.length,
    totalComVoto: comVoto.length,
    votosTop,
    percentualTop: Math.min(100, Math.max(0, percentualTop)),
    liderNome: top[0]?.nome ?? null,
  }
}

export function filtrarEOrdenarRanking(
  ranked: ReadonlyArray<RankedMunicipio>,
  params: {
    filterMode: RankingFilterMode
    sortOption: RankingSortOption
    query: string
  },
): RankedMunicipio[] {
  const { filterMode, sortOption, query } = params
  const q = normalizeSearchText(query)

  const filtrados = ranked.filter((m) => {
    if (filterMode === 'com-votos' && (m.semDados || m.votos <= 0)) return false
    if (filterMode === 'sem-votos' && (m.semDados || m.votos > 0)) return false
    if (q) {
      const nomeNorm = normalizeSearchText(m.nome)
      if (!nomeNorm.includes(q) && !m.codigo.includes(q)) return false
    }
    return true
  })

  const copia = [...filtrados]
  copia.sort((a, b) => {
    // Municípios sem dados sempre ao final
    const aSem = Boolean(a.semDados)
    const bSem = Boolean(b.semDados)
    if (aSem !== bSem) return aSem ? 1 : -1

    if (sortOption === 'nome-asc') {
      return a.nome.localeCompare(b.nome, 'pt-BR')
    }
    if (sortOption === 'votos-asc') {
      return a.votos - b.votos || a.nome.localeCompare(b.nome, 'pt-BR')
    }
    if (sortOption === 'cobertura-desc') {
      const ac = a.coberturaSecoesPct ?? -1
      const bc = b.coberturaSecoesPct ?? -1
      return bc - ac || b.votos - a.votos || a.nome.localeCompare(b.nome, 'pt-BR')
    }
    if (sortOption === 'cobertura-asc') {
      const ac = a.coberturaSecoesPct ?? Infinity
      const bc = b.coberturaSecoesPct ?? Infinity
      return ac - bc || a.votos - b.votos || a.nome.localeCompare(b.nome, 'pt-BR')
    }

    // Padrão: votos-desc
    return b.votos - a.votos || a.nome.localeCompare(b.nome, 'pt-BR')
  })

  return copia
}
