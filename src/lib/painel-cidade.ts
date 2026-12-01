/** Tipos e helpers do painel por cidade (espelho do Atendimento). */

import { normalizarSiglaPartido, siglaPartidoDeNumero } from '@/lib/partidos-tse'

export type AnoPartidoPainel = '2024' | '2026'

export type PainelHistoricoMatch = {
  urna: string
  cargo: string
  numero: string
  /** Votos nominais no município filtrado do painel. */
  votos: number
  motivo: 'urna' | 'civil' | 'parcial'
  /** Situação no pleito (quando conhecida). */
  situacao: string
}

/** Uma disputa (atual ou anterior) na linha do tempo do candidato. */
export type PainelEleicaoHistorico = {
  ano: '2022' | '2024' | '2026'
  cargo: string
  numero: string
  urna: string
  votos: number
  situacao: string
  /** Pleito exibido na tabela do painel. */
  atual?: boolean
  motivo?: PainelHistoricoMatch['motivo']
}

/** Indica participação em eleições anteriores (pareamento com evolução). */
export type PainelCidadeHistorico = {
  a2022: boolean
  a2024: boolean
  match2022: PainelHistoricoMatch | null
  match2024: PainelHistoricoMatch | null
  /** Atual + anteriores, do mais recente ao mais antigo. */
  eleicoes: PainelEleicaoHistorico[]
}

export type ContagemSituacaoHistorico = {
  total: number
  eleito: number
  suplente: number
  naoEleito: number
  semSituacao: number
}

export type PainelCidadeCandidato = {
  urna: string
  nome: string
  numero: string
  partido: string
  situacao: string
  /** Votos nominais no município selecionado. */
  votos: number
  /**
   * Total de votos nominais do candidato no estado (todas as cidades).
   * Usado para % da cidade no total do candidato (deputados).
   */
  votosTotal?: number
  sq: string
  cargo: string
  ano: AnoPartidoPainel
  /** Preenchido quando há correspondência em eleições anteriores. */
  historico?: PainelCidadeHistorico
}

export function candidatoTemHistorico(c: PainelCidadeCandidato): boolean {
  return Boolean(c.historico?.a2022 || c.historico?.a2024)
}

/** % que a cidade representa no total do candidato. */
export function pctCidadeNoTotal(votosCidade: number, votosTotal: number | undefined): number | null {
  if (votosTotal == null || votosTotal <= 0) return null
  return (votosCidade / votosTotal) * 100
}

export function formatarPctCidade(pct: number): string {
  return `${pct.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`
}

export type PainelCidadePartido = {
  partido: string
  votos: number
  eleitos: number
}

export type PainelCidadeCargos = {
  federal2026: PainelCidadeCandidato[]
  estadual2026: PainelCidadeCandidato[]
  prefeito2024: PainelCidadeCandidato[]
  vereador2024: PainelCidadeCandidato[]
}

export type PainelCidadeDetalhe = {
  municipio: string
  codigo: string
  cargos: PainelCidadeCargos
  partidos: Record<AnoPartidoPainel, PainelCidadePartido[]>
}

export type PainelCidadeMunicipioOpcao = {
  nome: string
  codigo: string
}

export function normalizeMunicipioKey(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim()
}

export function formatarVotosPainel(n: number): string {
  return new Intl.NumberFormat('pt-BR').format(n)
}

export function isSituacaoEleito(situacao: string): boolean {
  const n = String(situacao || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!n) return false
  if (/\bnao\s+eleito\b/.test(n)) return false
  return /\beleito\b/.test(n)
}

export type SiglaSituacao = { sigla: 'E' | 'S' | 'N' | '—'; tom: 'amarelo' | 'verde' | 'neutro' }

export function siglaSituacao(situacao: string): SiglaSituacao {
  if (isSituacaoEleito(situacao)) return { sigla: 'E', tom: 'amarelo' }
  const texto = situacao.trim()
  if (/suplente/i.test(texto)) return { sigla: 'S', tom: 'verde' }
  if (!texto || texto.startsWith('#')) return { sigla: '—', tom: 'neutro' }
  return { sigla: 'N', tom: 'neutro' }
}

/** Conta eleito / suplente / não eleito nas disputas conhecidas. */
export function contarSituacoesHistorico(
  eleicoes: PainelEleicaoHistorico[],
): ContagemSituacaoHistorico {
  const out: ContagemSituacaoHistorico = {
    total: eleicoes.length,
    eleito: 0,
    suplente: 0,
    naoEleito: 0,
    semSituacao: 0,
  }
  for (const e of eleicoes) {
    const s = siglaSituacao(e.situacao).sigla
    if (s === 'E') out.eleito += 1
    else if (s === 'S') out.suplente += 1
    else if (s === 'N') out.naoEleito += 1
    else out.semSituacao += 1
  }
  return out
}

export function limparNomeUrna(urna: string, numero?: string): string {
  let nome = String(urna || '').trim()
  if (!nome) return nome
  const nr = String(numero || '').replace(/\D/g, '')
  if (nr) {
    const esc = nr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    nome = nome.replace(new RegExp(`^${esc}\\s*`, 'i'), '').trim()
    nome = nome.replace(new RegExp(`\\s+${esc}$`, 'i'), '').trim()
  }
  nome = nome.replace(/\s+\d{2,5}$/, '').trim()
  nome = nome.replace(/^\d{2,5}\s+/, '').trim()
  return nome
}

export function agregarPartidos(
  candidatos: PainelCidadeCandidato[],
  filtro: (c: PainelCidadeCandidato) => boolean,
): PainelCidadePartido[] {
  const map = new Map<string, PainelCidadePartido>()
  for (const c of candidatos) {
    if (!filtro(c)) continue
    const key = normalizarSiglaPartido(c.partido || siglaPartidoDeNumero(c.numero))
    const cur = map.get(key) ?? { partido: key, votos: 0, eleitos: 0 }
    cur.votos += c.votos
    if (isSituacaoEleito(c.situacao)) cur.eleitos += 1
    map.set(key, cur)
  }
  return [...map.values()].sort((a, b) => b.votos - a.votos || a.partido.localeCompare(b.partido))
}
