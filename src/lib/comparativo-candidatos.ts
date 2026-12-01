import type {
  ResultadoSecao2026Candidato,
  ResultadoSecao2026Local,
  ResultadoSecao2026Payload,
  ResultadoSecao2026SecaoMulti,
} from '@/lib/resultado-secao-2026'
import { formatarSituacaoEleitoral } from '@/lib/resultados-format'
import { normalizeSearchText } from '@/lib/services/busca-global-service'

export const CORES_COMPARATIVO: readonly string[] = [
  '#F2B900', // Dourado institucional
  '#3B6EE8', // Azul royal
  '#8B5CF6', // Violeta
  '#10B981', // Esmeralda
  '#F97316', // Laranja
]

export function corDoCandidatoComparativo(ordem: number): string {
  return CORES_COMPARATIVO[ordem % CORES_COMPARATIVO.length]
}

export interface CandidatoComparadoResumo {
  index: number
  candidato: ResultadoSecao2026Candidato
  cor: string
  posicao: number | null
  votos: number
  pctNominais: number | null
  pctGrupo: number
  secoesComVoto: number
  totalSecoes: number
  municipiosComVoto: number
  totalMunicipios: number
  situacao: ReturnType<typeof formatarSituacaoEleitoral>
}

export interface ResumoComparativoGeral {
  candidatos: CandidatoComparadoResumo[]
  totalNominaisTerritorio: number
  totalGrupo: number
  diferencaAbsoluta: number
  diferencaPP: number | null
  participacaoCombinadaPct: number | null
  liderancasMunicipio: Array<{
    index: number
    nome: string
    cor: string
    vitorias: number
  }>
  empatesMunicipio: number
  municipiosAvaliados: number
}

export interface LinhaTerritorialComparada {
  key: string
  titulo: string
  subtitulo?: string
  votosPorCandidato: number[]
  totalGrupo: number
  diferencaTop2: number
  liderOrdem: number | null
  empate: boolean
  semDados?: boolean
  zona?: number
  secao?: number
  bairro?: string | null
  localKey?: string
}

export type ComparativoTerritorioSort = 'total-desc' | 'diff-desc' | 'ordem'

const SEM_BAIRRO = 'SEM BAIRRO INFORMADO'
const SEM_LOCAL = 'Local não identificado'

function bairroDeLocal(local: ResultadoSecao2026Local | null): string {
  const b = local?.bairro?.trim().replace(/\s+/g, ' ').toUpperCase()
  return b || SEM_BAIRRO
}

function localKeyDeSecaoMulti(s: ResultadoSecao2026SecaoMulti): string {
  return s.l != null ? `local:${s.l}` : `sem-local:${s.m}:${s.z}`
}

function calcularMetricasLinha(votosPorCandidato: number[]): {
  totalGrupo: number
  diferencaTop2: number
  liderOrdem: number | null
  empate: boolean
} {
  const totalGrupo = votosPorCandidato.reduce((acc, v) => acc + v, 0)
  if (totalGrupo <= 0 || votosPorCandidato.length === 0) {
    return { totalGrupo: 0, diferencaTop2: 0, liderOrdem: null, empate: false }
  }
  const ordenados = votosPorCandidato
    .map((v, ordem) => ({ v, ordem }))
    .sort((a, b) => b.v - a.v)
  const top1 = ordenados[0]
  const top2 = ordenados[1] ?? { v: 0, ordem: -1 }
  const empate = top1.v > 0 && top1.v === top2.v
  return {
    totalGrupo,
    diferencaTop2: top1.v - top2.v,
    liderOrdem: empate ? null : top1.ordem,
    empate,
  }
}

export function calcularResumoComparativo(
  payload: ResultadoSecao2026Payload,
  secoesEscopo: ReadonlyArray<ResultadoSecao2026SecaoMulti>,
  indicesSelecionados: ReadonlyArray<number>,
  cargo: string,
): ResumoComparativoGeral {
  const cargoNorm = cargo.trim().toUpperCase()
  const indicesMesmoCargo: number[] = []
  for (let i = 0; i < payload.candidatos.length; i += 1) {
    if (payload.candidatos[i].cargo.trim().toUpperCase() === cargoNorm) {
      indicesMesmoCargo.push(i)
    }
  }

  let totalNominaisTerritorio = 0
  const municipiosSet = new Set<string>()
  const votosPorIdx = new Map<number, number>()
  const secoesComVotoPorIdx = new Map<number, number>()
  const municipiosComVotoPorIdx = new Map<number, Set<string>>()
  const votosPorMunicipio = new Map<string, number[]>()

  for (const idx of indicesSelecionados) {
    votosPorIdx.set(idx, 0)
    secoesComVotoPorIdx.set(idx, 0)
    municipiosComVotoPorIdx.set(idx, new Set())
  }

  for (const s of secoesEscopo) {
    municipiosSet.add(s.m)
    for (const idxCargo of indicesMesmoCargo) {
      const v = s.v[idxCargo]
      if (typeof v === 'number' && v > 0) totalNominaisTerritorio += v
    }

    let munVec = votosPorMunicipio.get(s.m)
    if (!munVec) {
      munVec = new Array<number>(indicesSelecionados.length).fill(0)
      votosPorMunicipio.set(s.m, munVec)
    }

    for (let pos = 0; pos < indicesSelecionados.length; pos += 1) {
      const idx = indicesSelecionados[pos]
      const v = s.v[idx] ?? 0
      if (v > 0) {
        votosPorIdx.set(idx, (votosPorIdx.get(idx) ?? 0) + v)
        secoesComVotoPorIdx.set(idx, (secoesComVotoPorIdx.get(idx) ?? 0) + 1)
        municipiosComVotoPorIdx.get(idx)?.add(s.m)
        munVec[pos] += v
      }
    }
  }

  const totalSecoes = secoesEscopo.length
  const totalMunicipios = municipiosSet.size

  const base = indicesSelecionados.map((index) => {
    const candidato = payload.candidatos[index]
    const votos = votosPorIdx.get(index) ?? 0
    return {
      index,
      candidato,
      votos,
      secoesComVoto: secoesComVotoPorIdx.get(index) ?? 0,
      municipiosComVoto: municipiosComVotoPorIdx.get(index)?.size ?? 0,
    }
  })

  // Ordena por votos decrescentes (desempate determinístico alfabético)
  base.sort(
    (a, b) =>
      b.votos - a.votos ||
      a.candidato.nome.localeCompare(b.candidato.nome, 'pt-BR', { sensitivity: 'base' }),
  )

  const totalGrupo = base.reduce((acc, item) => acc + item.votos, 0)

  let lastVotos: number | null = null
  let lastRank = 0
  let countPositivos = 0

  const candidatos: CandidatoComparadoResumo[] = base.map((item, ordem) => {
    let posicao: number | null = null
    if (item.votos > 0) {
      countPositivos += 1
      if (lastVotos !== null && item.votos === lastVotos) {
        posicao = lastRank
      } else {
        posicao = countPositivos
        lastRank = countPositivos
        lastVotos = item.votos
      }
    }
    return {
      index: item.index,
      candidato: item.candidato,
      cor: corDoCandidatoComparativo(ordem),
      posicao,
      votos: item.votos,
      pctNominais:
        totalNominaisTerritorio > 0
          ? (item.votos / totalNominaisTerritorio) * 100
          : null,
      pctGrupo: totalGrupo > 0 ? (item.votos / totalGrupo) * 100 : 0,
      secoesComVoto: item.secoesComVoto,
      totalSecoes,
      municipiosComVoto: item.municipiosComVoto,
      totalMunicipios,
      situacao: formatarSituacaoEleitoral(item.candidato.situacao, item.candidato.nome),
    }
  })

  const top1 = candidatos[0]
  const top2 = candidatos[1]
  const diferencaAbsoluta = top1 && top2 ? top1.votos - top2.votos : 0
  const diferencaPP =
    top1 &&
    top2 &&
    top1.pctNominais !== null &&
    top2.pctNominais !== null
      ? top1.pctNominais - top2.pctNominais
      : null
  const participacaoCombinadaPct =
    totalNominaisTerritorio > 0 ? (totalGrupo / totalNominaisTerritorio) * 100 : null

  // Lideranças por município seguindo a ordem final (já com cores atribuídas)
  const idxParaOrdemFinal = new Map<number, number>()
  candidatos.forEach((c, ordem) => idxParaOrdemFinal.set(c.index, ordem))
  const vitoriasPorOrdem = new Array<number>(candidatos.length).fill(0)
  let empatesMunicipio = 0
  let municipiosAvaliados = 0

  for (const vecOriginal of votosPorMunicipio.values()) {
    const vecOrdenado = new Array<number>(candidatos.length).fill(0)
    for (let pos = 0; pos < indicesSelecionados.length; pos += 1) {
      const ordemFinal = idxParaOrdemFinal.get(indicesSelecionados[pos])
      if (ordemFinal !== undefined) vecOrdenado[ordemFinal] = vecOriginal[pos]
    }
    const metricas = calcularMetricasLinha(vecOrdenado)
    if (metricas.totalGrupo <= 0) continue
    municipiosAvaliados += 1
    if (metricas.empate) {
      empatesMunicipio += 1
    } else if (metricas.liderOrdem !== null) {
      vitoriasPorOrdem[metricas.liderOrdem] += 1
    }
  }

  const liderancasMunicipio = candidatos.map((c, ordem) => ({
    index: c.index,
    nome: c.candidato.nome,
    cor: c.cor,
    vitorias: vitoriasPorOrdem[ordem],
  }))

  return {
    candidatos,
    totalNominaisTerritorio,
    totalGrupo,
    diferencaAbsoluta,
    diferencaPP,
    participacaoCombinadaPct,
    liderancasMunicipio,
    empatesMunicipio,
    municipiosAvaliados,
  }
}

export function compararPorMunicipio(
  payload: ResultadoSecao2026Payload,
  secoesEscopo: ReadonlyArray<ResultadoSecao2026SecaoMulti>,
  indicesOrdenados: ReadonlyArray<number>,
): LinhaTerritorialComparada[] {
  const nomePorCodigo = new Map(payload.municipios.map((m) => [m.codigo, m.nome]))
  const map = new Map<string, number[]>()

  for (const s of secoesEscopo) {
    let vec = map.get(s.m)
    if (!vec) {
      vec = new Array<number>(indicesOrdenados.length).fill(0)
      map.set(s.m, vec)
    }
    for (let i = 0; i < indicesOrdenados.length; i += 1) {
      vec[i] += s.v[indicesOrdenados[i]] ?? 0
    }
  }

  return Array.from(map.entries()).map(([codigo, votosPorCandidato]) => {
    const m = calcularMetricasLinha(votosPorCandidato)
    return {
      key: codigo,
      titulo: nomePorCodigo.get(codigo) ?? codigo,
      votosPorCandidato,
      ...m,
    }
  })
}

export function compararPorBairro(
  secoesMunicipio: ReadonlyArray<ResultadoSecao2026SecaoMulti>,
  locaisMap: Map<number, ResultadoSecao2026Local>,
  indicesOrdenados: ReadonlyArray<number>,
): LinhaTerritorialComparada[] {
  const map = new Map<string, number[]>()

  for (const s of secoesMunicipio) {
    const local = s.l != null ? locaisMap.get(s.l) ?? null : null
    const bairro = bairroDeLocal(local)
    let vec = map.get(bairro)
    if (!vec) {
      vec = new Array<number>(indicesOrdenados.length).fill(0)
      map.set(bairro, vec)
    }
    for (let i = 0; i < indicesOrdenados.length; i += 1) {
      vec[i] += s.v[indicesOrdenados[i]] ?? 0
    }
  }

  return Array.from(map.entries()).map(([bairro, votosPorCandidato]) => {
    const m = calcularMetricasLinha(votosPorCandidato)
    return {
      key: bairro,
      titulo: bairro,
      bairro,
      votosPorCandidato,
      ...m,
    }
  })
}

export function compararPorLocal(
  secoesMunicipio: ReadonlyArray<ResultadoSecao2026SecaoMulti>,
  locaisMap: Map<number, ResultadoSecao2026Local>,
  indicesOrdenados: ReadonlyArray<number>,
  bairroFiltro?: string | null,
): LinhaTerritorialComparada[] {
  const map = new Map<
    string,
    { nome: string; bairro: string; zona: number; votos: number[] }
  >()

  for (const s of secoesMunicipio) {
    const local = s.l != null ? locaisMap.get(s.l) ?? null : null
    const bairro = bairroDeLocal(local)
    if (bairroFiltro && bairro !== bairroFiltro) continue

    const key = localKeyDeSecaoMulti(s)
    let agg = map.get(key)
    if (!agg) {
      agg = {
        nome: local?.nome?.trim() || SEM_LOCAL,
        bairro,
        zona: local?.zona ?? s.z,
        votos: new Array<number>(indicesOrdenados.length).fill(0),
      }
      map.set(key, agg)
    }
    for (let i = 0; i < indicesOrdenados.length; i += 1) {
      agg.votos[i] += s.v[indicesOrdenados[i]] ?? 0
    }
  }

  return Array.from(map.entries()).map(([key, agg]) => {
    const m = calcularMetricasLinha(agg.votos)
    return {
      key,
      titulo: agg.nome,
      subtitulo: agg.bairro !== SEM_BAIRRO ? agg.bairro : undefined,
      bairro: agg.bairro,
      localKey: key,
      zona: agg.zona,
      votosPorCandidato: agg.votos,
      ...m,
    }
  })
}

export function compararPorSecao(
  secoesMunicipio: ReadonlyArray<ResultadoSecao2026SecaoMulti>,
  locaisMap: Map<number, ResultadoSecao2026Local>,
  indicesOrdenados: ReadonlyArray<number>,
  filtro?: { bairro?: string | null; localKey?: string | null },
): LinhaTerritorialComparada[] {
  const lista: LinhaTerritorialComparada[] = []

  for (const s of secoesMunicipio) {
    const local = s.l != null ? locaisMap.get(s.l) ?? null : null
    const bairro = bairroDeLocal(local)
    const localKey = localKeyDeSecaoMulti(s)
    if (filtro?.bairro && bairro !== filtro.bairro) continue
    if (filtro?.localKey && localKey !== filtro.localKey) continue

    const votosPorCandidato = indicesOrdenados.map((idx) => s.v[idx] ?? 0)
    const m = calcularMetricasLinha(votosPorCandidato)
    lista.push({
      key: `${s.m}-${s.z}-${s.s}`,
      titulo: `Seção ${String(s.s).padStart(4, '0')}`,
      subtitulo: `Zona ${s.z} · ${local?.nome?.trim() || SEM_LOCAL}`,
      zona: s.z,
      secao: s.s,
      bairro,
      localKey,
      votosPorCandidato,
      ...m,
    })
  }

  return lista
}

export function filtrarEOrdenarComparativoTerritorial(
  items: ReadonlyArray<LinhaTerritorialComparada>,
  params: { query: string; sortOption: ComparativoTerritorioSort },
): LinhaTerritorialComparada[] {
  const qNorm = normalizeSearchText(params.query)
  const filtered = qNorm
    ? items.filter((item) =>
        normalizeSearchText(`${item.titulo} ${item.subtitulo ?? ''}`).includes(qNorm),
      )
    : [...items]

  filtered.sort((a, b) => {
    switch (params.sortOption) {
      case 'total-desc':
        return (
          b.totalGrupo - a.totalGrupo ||
          a.titulo.localeCompare(b.titulo, 'pt-BR', { sensitivity: 'base' })
        )
      case 'diff-desc':
        return (
          b.diferencaTop2 - a.diferencaTop2 ||
          b.totalGrupo - a.totalGrupo ||
          a.titulo.localeCompare(b.titulo, 'pt-BR', { sensitivity: 'base' })
        )
      case 'ordem':
        if (a.zona != null && b.zona != null && a.secao != null && b.secao != null) {
          return a.zona - b.zona || a.secao - b.secao
        }
        return a.titulo.localeCompare(b.titulo, 'pt-BR', { sensitivity: 'base' })
    }
  })

  return filtered
}
