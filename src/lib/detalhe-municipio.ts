import type {
  ResultadoSecao2026Local,
  ResultadoSecao2026Payload,
  ResultadoSecao2026Secao,
} from '@/lib/resultado-secao-2026'
import { normalizeSearchText } from '@/lib/services/busca-global-service'

export type DetalheTab = 'bairros' | 'locais' | 'secoes'
export type DetalheFilterMode = 'com-votos' | 'todos' | 'sem-votos'
export type DetalheSortOption = 'votos-desc' | 'votos-asc' | 'ordem'

const SEM_BAIRRO = 'SEM BAIRRO INFORMADO'
const SEM_LOCAL = 'Local não identificado'

export interface BairroRankedItem {
  key: string
  nome: string
  votos: number
  pctMunicipio: number
  secoes: number
  secoesComVoto: number
  locais: number
  posicaoOriginal: number | null
}

export interface LocalRankedItem {
  key: string
  localId: number | null
  nome: string
  bairro: string
  endereco: string
  zona: number
  votos: number
  pctMunicipio: number
  secoes: number
  secoesComVoto: number
  posicaoOriginal: number | null
}

export interface SecaoRankedItem {
  key: string
  zona: number
  secao: number
  localId: number | null
  localKey: string
  localNome: string
  bairro: string
  votos: number
  pctMunicipio: number
  posicaoOriginal: number | null
}

function bairroDeLocal(local: ResultadoSecao2026Local | null): string {
  const b = local?.bairro?.trim().replace(/\s+/g, ' ').toUpperCase()
  return b || SEM_BAIRRO
}

export function localKeyDeSecao(s: ResultadoSecao2026Secao): string {
  return s.l != null ? `local:${s.l}` : `sem-local:${s.m}:${s.z}`
}

/**
 * Aplica Standard Competition Ranking (1, 2, 2, 4) sobre registros já ordenados
 * de forma determinística por votação decrescente. Itens com 0 votos recebem null.
 */
function atribuirPosicaoOriginal<T extends { votos: number }>(
  ordenadosPorVoto: T[],
): Array<T & { posicaoOriginal: number | null }> {
  let lastVotos: number | null = null
  let lastRank = 0
  let countPositivos = 0

  return ordenadosPorVoto.map((item) => {
    let posicaoOriginal: number | null = null
    if (item.votos > 0) {
      countPositivos += 1
      if (lastVotos !== null && item.votos === lastVotos) {
        posicaoOriginal = lastRank
      } else {
        posicaoOriginal = countPositivos
        lastRank = countPositivos
        lastVotos = item.votos
      }
    }
    return { ...item, posicaoOriginal }
  })
}

export function resumirBairrosMunicipio(
  secoesMunicipio: ReadonlyArray<ResultadoSecao2026Secao>,
  locaisMap: Map<number, ResultadoSecao2026Local>,
  totalVotosMunicipio: number,
): BairroRankedItem[] {
  const map = new Map<
    string,
    { votos: number; secoes: number; secoesComVoto: number; locais: Set<string> }
  >()

  for (const s of secoesMunicipio) {
    const local = s.l != null ? locaisMap.get(s.l) ?? null : null
    const bairro = bairroDeLocal(local)
    let agg = map.get(bairro)
    if (!agg) {
      agg = { votos: 0, secoes: 0, secoesComVoto: 0, locais: new Set() }
      map.set(bairro, agg)
    }
    agg.votos += s.v
    agg.secoes += 1
    if (s.v > 0) agg.secoesComVoto += 1
    agg.locais.add(localKeyDeSecao(s))
  }

  const base = Array.from(map.entries()).map(([nome, agg]) => ({
    key: nome,
    nome,
    votos: agg.votos,
    pctMunicipio: totalVotosMunicipio > 0 ? (agg.votos / totalVotosMunicipio) * 100 : 0,
    secoes: agg.secoes,
    secoesComVoto: agg.secoesComVoto,
    locais: agg.locais.size,
  }))

  base.sort(
    (a, b) =>
      b.votos - a.votos ||
      a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }),
  )

  return atribuirPosicaoOriginal(base)
}

export function resumirLocaisMunicipio(
  secoesMunicipio: ReadonlyArray<ResultadoSecao2026Secao>,
  locaisMap: Map<number, ResultadoSecao2026Local>,
  totalVotosMunicipio: number,
  bairroFiltro?: string | null,
): LocalRankedItem[] {
  const map = new Map<
    string,
    {
      localId: number | null
      nome: string
      bairro: string
      endereco: string
      zona: number
      votos: number
      secoes: number
      secoesComVoto: number
    }
  >()

  for (const s of secoesMunicipio) {
    const local = s.l != null ? locaisMap.get(s.l) ?? null : null
    const bairro = bairroDeLocal(local)
    if (bairroFiltro && bairro !== bairroFiltro) continue

    const key = localKeyDeSecao(s)
    let agg = map.get(key)
    if (!agg) {
      agg = {
        localId: s.l,
        nome: local?.nome?.trim() || SEM_LOCAL,
        bairro,
        endereco: local?.endereco?.trim() || '',
        zona: local?.zona ?? s.z,
        votos: 0,
        secoes: 0,
        secoesComVoto: 0,
      }
      map.set(key, agg)
    }
    agg.votos += s.v
    agg.secoes += 1
    if (s.v > 0) agg.secoesComVoto += 1
  }

  const base = Array.from(map.entries()).map(([key, agg]) => ({
    key,
    localId: agg.localId,
    nome: agg.nome,
    bairro: agg.bairro,
    endereco: agg.endereco,
    zona: agg.zona,
    votos: agg.votos,
    pctMunicipio: totalVotosMunicipio > 0 ? (agg.votos / totalVotosMunicipio) * 100 : 0,
    secoes: agg.secoes,
    secoesComVoto: agg.secoesComVoto,
  }))

  base.sort(
    (a, b) =>
      b.votos - a.votos ||
      a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }) ||
      a.zona - b.zona,
  )

  return atribuirPosicaoOriginal(base)
}

export function resumirSecoesMunicipio(
  secoesMunicipio: ReadonlyArray<ResultadoSecao2026Secao>,
  locaisMap: Map<number, ResultadoSecao2026Local>,
  totalVotosMunicipio: number,
  filtro?: { bairro?: string | null; localKey?: string | null },
): SecaoRankedItem[] {
  const base: Array<Omit<SecaoRankedItem, 'posicaoOriginal'>> = []

  for (const s of secoesMunicipio) {
    const local = s.l != null ? locaisMap.get(s.l) ?? null : null
    const bairro = bairroDeLocal(local)
    const localKey = localKeyDeSecao(s)
    if (filtro?.bairro && bairro !== filtro.bairro) continue
    if (filtro?.localKey && localKey !== filtro.localKey) continue

    base.push({
      key: `${s.m}-${s.z}-${s.s}`,
      zona: s.z,
      secao: s.s,
      localId: s.l,
      localKey,
      localNome: local?.nome?.trim() || SEM_LOCAL,
      bairro,
      votos: s.v,
      pctMunicipio: totalVotosMunicipio > 0 ? (s.v / totalVotosMunicipio) * 100 : 0,
    })
  }

  base.sort((a, b) => b.votos - a.votos || a.zona - b.zona || a.secao - b.secao)

  return atribuirPosicaoOriginal(base)
}

export function filtrarEOrdenarDetalhe<
  T extends { votos: number; key: string },
>(
  items: ReadonlyArray<T>,
  params: {
    filterMode: DetalheFilterMode
    sortOption: DetalheSortOption
    query: string
    getSearchText: (item: T) => string
    compareNaturalOrder: (a: T, b: T) => number
  },
): T[] {
  const qNorm = normalizeSearchText(params.query)

  const filtered = items.filter((item) => {
    if (params.filterMode === 'com-votos' && item.votos <= 0) return false
    if (params.filterMode === 'sem-votos' && item.votos > 0) return false
    if (qNorm.length > 0 && !normalizeSearchText(params.getSearchText(item)).includes(qNorm)) {
      return false
    }
    return true
  })

  const sorted = [...filtered]
  sorted.sort((a, b) => {
    switch (params.sortOption) {
      case 'votos-desc':
        return b.votos - a.votos || params.compareNaturalOrder(a, b)
      case 'votos-asc':
        return a.votos - b.votos || params.compareNaturalOrder(a, b)
      case 'ordem':
        return params.compareNaturalOrder(a, b)
    }
  })

  return sorted
}

/**
 * Soma os votos nominais de todos os candidatos do mesmo cargo na seção especificada,
 * usando diretamente o payload oficial de seções. Retorna null se a seção não existir.
 */
export function calcularVotosNominaisCargoNaSecao(
  payload: ResultadoSecao2026Payload | null,
  cargo: string,
  municipioCodigo: string,
  zona: number,
  secao: number,
): number | null {
  if (!payload) return null
  const cargoNorm = cargo.trim().toUpperCase()
  const indicesMesmoCargo: number[] = []
  for (let i = 0; i < payload.candidatos.length; i += 1) {
    if (payload.candidatos[i].cargo.trim().toUpperCase() === cargoNorm) {
      indicesMesmoCargo.push(i)
    }
  }
  if (indicesMesmoCargo.length === 0) return null

  const registro = payload.secoes.find(
    (s) => s.m === municipioCodigo && s.z === zona && s.s === secao,
  )
  if (!registro) return null

  let soma = 0
  for (const idx of indicesMesmoCargo) {
    const v = registro.v[idx]
    if (typeof v === 'number' && v > 0) soma += v
  }
  return soma
}

