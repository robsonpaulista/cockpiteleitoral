/** Resultado por seção 2026 — tipos e helpers essenciais (fonte: Cockpit X). */

export type ResultadoSecao2026Meta = {
  eleicao: string
  turno: number
  geradoEm: string
  totalSecoes: number
  totalMunicipios: number
}

export type ResultadoSecao2026Candidato = {
  id: string
  nome: string
  numero: string
  cargo: string
  partido?: string
  situacao?: string
  fonte: string
  totalVotos: number
  secoesNoRelatorio: number
  comparativo: boolean
  /** Sequencial TSE (DivulgaCand) — usado para foto. */
  sq?: string
}

export type ResultadoSecao2026Municipio = { codigo: string; nome: string }

export type ResultadoSecao2026Local = {
  id: number
  municipio: string
  zona: number
  nome: string
  endereco: string
  bairro: string
  cep: string
  lat: number | null
  lng: number | null
}

export type ResultadoSecao2026SecaoMulti = {
  m: string
  z: number
  s: number
  l: number | null
  v: number[]
}

export type ResultadoSecao2026Secao = {
  m: string
  z: number
  s: number
  v: number
  l: number | null
}

export type ResultadoSecao2026Payload = {
  meta: ResultadoSecao2026Meta
  candidatos: ResultadoSecao2026Candidato[]
  municipios: ResultadoSecao2026Municipio[]
  locais: ResultadoSecao2026Local[]
  secoes: ResultadoSecao2026SecaoMulti[]
}

export type ResultadoSecao2026Filtro = {
  municipio?: string | null
  zona?: number | null
}

export function filtrarSecoes2026<T extends { m: string; z: number }>(
  secoes: T[],
  filtro: ResultadoSecao2026Filtro,
): T[] {
  return secoes.filter(
    (s) =>
      (filtro.municipio == null || filtro.municipio === '' || s.m === filtro.municipio) &&
      (filtro.zona == null || s.z === filtro.zona),
  )
}

export type MunicipioResumo2026 = {
  codigo: string
  nome: string
  votos: number
  secoes: number
  secoesComVoto: number
  locais: number
  zonas: number[]
  pctTotal: number
  mediaSecao: number
}

export type BairroResumo2026 = {
  nome: string
  votos: number
  secoes: number
  secoesComVoto: number
  locais: number
  pctMunicipio: number
  mediaSecao: number
}

export type SecaoResumoBairro2026 = {
  zona: number
  secao: number
  localId: number | null
  localNome: string
  votos: number
  pctBairro: number
}

const SEM_BAIRRO = 'SEM BAIRRO INFORMADO'
const SEM_LOCAL = 'Local não identificado'

function bairroDe(local: ResultadoSecao2026Local | null): string {
  const b = local?.bairro?.trim().replace(/\s+/g, ' ').toUpperCase()
  return b || SEM_BAIRRO
}

export type SecaoDetalhe2026 = ResultadoSecao2026Secao & {
  municipioNome: string
  local: ResultadoSecao2026Local | null
}

export type ResumoGeral2026 = {
  votos: number
  secoes: number
  secoesComVoto: number
  secoesSemVoto: number
  municipios: number
  municipiosComVoto: number
  locais: number
  mediaSecao: number
  maiorSecao: SecaoDetalhe2026 | null
}

export function listarCandidatos2026(
  payload: ResultadoSecao2026Payload,
): ResultadoSecao2026Candidato[] {
  return [...payload.candidatos].sort(
    (a, b) =>
      a.nome.localeCompare(b.nome, 'pt-BR') ||
      a.numero.localeCompare(b.numero, 'pt-BR') ||
      b.totalVotos - a.totalVotos,
  )
}

export function secoesDoCandidatoPorIndice2026(
  secoes: ResultadoSecao2026SecaoMulti[],
  indice: number,
): ResultadoSecao2026Secao[] {
  return secoes.map((s) => ({ m: s.m, z: s.z, s: s.s, l: s.l, v: s.v[indice] ?? 0 }))
}

export function secoesDoCandidato2026(
  payload: ResultadoSecao2026Payload,
  candidato: ResultadoSecao2026Candidato,
): ResultadoSecao2026Secao[] {
  const indice = payload.candidatos.findIndex((c) => c.id === candidato.id)
  if (indice < 0) return []
  return secoesDoCandidatoPorIndice2026(payload.secoes, indice)
}

export function resumirCandidato2026(
  payload: ResultadoSecao2026Payload,
  secoes: ResultadoSecao2026Secao[],
): ResumoGeral2026 {
  return resumoGeral2026(payload, secoes)
}

function nomesMunicipio(payload: ResultadoSecao2026Payload): Map<string, string> {
  return new Map(payload.municipios.map((m) => [m.codigo, m.nome]))
}

function locaisPorId(payload: ResultadoSecao2026Payload): Map<number, ResultadoSecao2026Local> {
  return new Map(payload.locais.map((l) => [l.id, l]))
}

export function resumoGeral2026(
  payload: ResultadoSecao2026Payload,
  secoes: ResultadoSecao2026Secao[],
): ResumoGeral2026 {
  const votos = secoes.reduce((a, s) => a + s.v, 0)
  const secoesComVoto = secoes.filter((s) => s.v > 0).length
  const municipios = new Set(secoes.map((s) => s.m))
  const municipiosComVoto = new Set(secoes.filter((s) => s.v > 0).map((s) => s.m))
  const locais = new Set(secoes.map((s) => s.l).filter((l): l is number => l != null))
  let maior: ResultadoSecao2026Secao | null = null
  for (const s of secoes) if (!maior || s.v > maior.v) maior = s
  const nomes = nomesMunicipio(payload)
  const porId = locaisPorId(payload)
  return {
    votos,
    secoes: secoes.length,
    secoesComVoto,
    secoesSemVoto: secoes.length - secoesComVoto,
    municipios: municipios.size,
    municipiosComVoto: municipiosComVoto.size,
    locais: locais.size,
    mediaSecao: secoesComVoto ? votos / secoesComVoto : 0,
    maiorSecao:
      maior && maior.v > 0
        ? {
            ...maior,
            municipioNome: nomes.get(maior.m) ?? maior.m,
            local: maior.l != null ? porId.get(maior.l) ?? null : null,
          }
        : null,
  }
}

export function resumirMunicipios2026(
  payload: ResultadoSecao2026Payload,
  secoes: ResultadoSecao2026Secao[],
): MunicipioResumo2026[] {
  const total = secoes.reduce((a, s) => a + s.v, 0)
  const nomes = nomesMunicipio(payload)
  const acc = new Map<
    string,
    { votos: number; secoes: number; comVoto: number; locais: Set<number>; zonas: Set<number> }
  >()
  for (const s of secoes) {
    const cur = acc.get(s.m) ?? {
      votos: 0,
      secoes: 0,
      comVoto: 0,
      locais: new Set(),
      zonas: new Set(),
    }
    cur.votos += s.v
    cur.secoes += 1
    if (s.v > 0) cur.comVoto += 1
    if (s.l != null) cur.locais.add(s.l)
    cur.zonas.add(s.z)
    acc.set(s.m, cur)
  }
  return Array.from(acc.entries()).map(([codigo, c]) => ({
    codigo,
    nome: nomes.get(codigo) ?? codigo,
    votos: c.votos,
    secoes: c.secoes,
    secoesComVoto: c.comVoto,
    locais: c.locais.size,
    zonas: Array.from(c.zonas).sort((a, b) => a - b),
    pctTotal: total ? (c.votos / total) * 100 : 0,
    mediaSecao: c.comVoto ? c.votos / c.comVoto : 0,
  }))
}

/** Agrega votos do candidato por bairro dentro de um município. */
export function resumirBairros2026(
  payload: ResultadoSecao2026Payload,
  secoes: ResultadoSecao2026Secao[],
  municipioCodigo: string,
): BairroResumo2026[] {
  const porId = locaisPorId(payload)
  const doMunicipio = secoes.filter((s) => s.m === municipioCodigo)
  const total = doMunicipio.reduce((a, s) => a + s.v, 0)
  const acc = new Map<
    string,
    { votos: number; secoes: number; comVoto: number; locais: Set<number> }
  >()

  for (const s of doMunicipio) {
    const local = s.l != null ? porId.get(s.l) ?? null : null
    const bairro = bairroDe(local)
    const cur = acc.get(bairro) ?? {
      votos: 0,
      secoes: 0,
      comVoto: 0,
      locais: new Set(),
    }
    cur.votos += s.v
    cur.secoes += 1
    if (s.v > 0) cur.comVoto += 1
    if (s.l != null) cur.locais.add(s.l)
    acc.set(bairro, cur)
  }

  return Array.from(acc.entries())
    .map(([nome, c]) => ({
      nome,
      votos: c.votos,
      secoes: c.secoes,
      secoesComVoto: c.comVoto,
      locais: c.locais.size,
      pctMunicipio: total ? (c.votos / total) * 100 : 0,
      mediaSecao: c.comVoto ? c.votos / c.comVoto : 0,
    }))
    .sort((a, b) => b.votos - a.votos || a.nome.localeCompare(b.nome, 'pt-BR'))
}

/** Lista seções de um bairro com nome do local de votação. */
export function listarSecoesDoBairro2026(
  payload: ResultadoSecao2026Payload,
  secoes: ResultadoSecao2026Secao[],
  municipioCodigo: string,
  bairroNome: string,
): SecaoResumoBairro2026[] {
  const porId = locaisPorId(payload)
  const doBairro = secoes.filter((s) => {
    if (s.m !== municipioCodigo) return false
    const local = s.l != null ? porId.get(s.l) ?? null : null
    return bairroDe(local) === bairroNome
  })
  const total = doBairro.reduce((a, s) => a + s.v, 0)

  return doBairro
    .map((s) => {
      const local = s.l != null ? porId.get(s.l) ?? null : null
      const localNome = local?.nome?.trim() || SEM_LOCAL
      return {
        zona: s.z,
        secao: s.s,
        localId: s.l,
        localNome,
        votos: s.v,
        pctBairro: total ? (s.v / total) * 100 : 0,
      }
    })
    .sort(
      (a, b) =>
        b.votos - a.votos ||
        a.zona - b.zona ||
        a.secao - b.secao ||
        a.localNome.localeCompare(b.localNome, 'pt-BR'),
    )
}

function csvEsc(v: string | number): string {
  const t = String(v)
  return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}

/** Linha de comparação por seção: geral (índice 0) × parceiros. */
export type LinhaSecaoComparada2026 = {
  key: string
  municipioCodigo: string
  municipioNome: string
  bairro: string
  zona: number
  secao: number
  localNome: string
  votos: number[]
  pares: ParSecao2026[]
}

/** Geral × um parceiro numa seção. */
export type ParSecao2026 = {
  geral: number
  parceiro: number
  total: number
  lider: 0 | 1 | null
  saldo: number
  diferenca: number
  margemPct: number
  razaoPct: number | null
}

export type ModoFaixa2026 = 'votos' | 'pct' | 'razao'

export type FaixaDiferenca2026 = { id: string; rotulo: string; acima: number; ate: number | null }

export const FAIXAS_DIFERENCA_2026: Record<ModoFaixa2026, FaixaDiferenca2026[]> = {
  votos: [
    { id: 'v-empate', rotulo: 'Empate', acima: -1, ate: 0 },
    { id: 'v-1-2', rotulo: '1 a 2 votos', acima: 0, ate: 2 },
    { id: 'v-3-5', rotulo: '3 a 5 votos', acima: 2, ate: 5 },
    { id: 'v-6-10', rotulo: '6 a 10 votos', acima: 5, ate: 10 },
    { id: 'v-11-20', rotulo: '11 a 20 votos', acima: 10, ate: 20 },
    { id: 'v-21-50', rotulo: '21 a 50 votos', acima: 20, ate: 50 },
    { id: 'v-51', rotulo: 'Mais de 50 votos', acima: 50, ate: null },
  ],
  pct: [
    { id: 'p-empate', rotulo: 'Empate', acima: -1, ate: 0 },
    { id: 'p-5', rotulo: 'Até 5%', acima: 0, ate: 5 },
    { id: 'p-10', rotulo: '5% a 10%', acima: 5, ate: 10 },
    { id: 'p-25', rotulo: '10% a 25%', acima: 10, ate: 25 },
    { id: 'p-50', rotulo: '25% a 50%', acima: 25, ate: 50 },
    { id: 'p-75', rotulo: '50% a 75%', acima: 50, ate: 75 },
    { id: 'p-100', rotulo: 'Mais de 75%', acima: 75, ate: null },
  ],
  razao: [
    { id: 'r-zero', rotulo: 'Zerado', acima: -1, ate: 0 },
    { id: 'r-25', rotulo: 'Até 25%', acima: 0, ate: 25 },
    { id: 'r-50', rotulo: '25% a 50%', acima: 25, ate: 50 },
    { id: 'r-75', rotulo: '50% a 75%', acima: 50, ate: 75 },
    { id: 'r-100', rotulo: '75% a 100%', acima: 75, ate: 100 },
    { id: 'r-150', rotulo: '100% a 150%', acima: 100, ate: 150 },
    { id: 'r-mais', rotulo: 'Acima de 150%', acima: 150, ate: null },
  ],
}

export function razaoPct2026(geral: number, parceiro: number): number | null {
  if (geral > 0) return (parceiro / geral) * 100
  return parceiro > 0 ? Number.POSITIVE_INFINITY : null
}

export function parSecao2026(geral: number, parceiro: number): ParSecao2026 {
  const total = geral + parceiro
  const saldo = geral - parceiro
  const diferenca = Math.abs(saldo)
  return {
    geral,
    parceiro,
    total,
    lider: saldo > 0 ? 0 : saldo < 0 ? 1 : null,
    saldo,
    diferenca,
    margemPct: total ? (diferenca / total) * 100 : 0,
    razaoPct: razaoPct2026(geral, parceiro),
  }
}

export function compararSecoes2026(
  payload: ResultadoSecao2026Payload,
  secoes: ResultadoSecao2026SecaoMulti[],
  indices: number[],
): LinhaSecaoComparada2026[] {
  const nomes = nomesMunicipio(payload)
  const porId = locaisPorId(payload)
  return secoes.map((s) => {
    const votos = indices.map((ci) => s.v[ci] ?? 0)
    const local = s.l != null ? porId.get(s.l) ?? null : null
    return {
      key: `${s.m}|${s.z}|${s.s}`,
      municipioCodigo: s.m,
      municipioNome: nomes.get(s.m) ?? s.m,
      bairro: bairroDe(local),
      zona: s.z,
      secao: s.s,
      localNome: local?.nome?.trim() || SEM_LOCAL,
      votos,
      pares: votos.slice(1).map((v) => parSecao2026(votos[0] ?? 0, v)),
    }
  })
}

export function valorFaixa2026(par: ParSecao2026, modo: ModoFaixa2026): number {
  if (modo === 'votos') return par.diferenca
  if (modo === 'pct') return par.margemPct
  return par.razaoPct ?? Number.NaN
}

export function parNaFaixa2026(
  par: ParSecao2026,
  f: FaixaDiferenca2026,
  modo: ModoFaixa2026,
): boolean {
  if (!par.total) return false
  const v = valorFaixa2026(par, modo)
  return v > f.acima && (f.ate == null || v <= f.ate)
}

export function secoesComparadasParaCsv2026(
  linhas: LinhaSecaoComparada2026[],
  candidatos: ResultadoSecao2026Candidato[],
): string {
  const geral = candidatos[0]?.nome ?? ''
  const parceiros = candidatos.slice(1)
  const pct = (v: number) => v.toFixed(2).replace('.', ',')
  const header = [
    'municipio',
    'bairro',
    'zona',
    'secao',
    'local',
    ...candidatos.map((c) => `${c.nome} (${c.numero})`),
    ...parceiros.flatMap((c) => [
      `${geral} menos ${c.nome}`,
      `margem % ${geral} x ${c.nome}`,
      `${c.nome} em % de ${geral}`,
    ]),
  ]
  const rows = linhas.map((l) =>
    [
      l.municipioNome,
      l.bairro,
      l.zona,
      l.secao,
      l.localNome,
      ...l.votos,
      ...l.pares.flatMap((par) => [
        par.saldo,
        par.total ? pct(par.margemPct) : '',
        par.razaoPct == null
          ? ''
          : Number.isFinite(par.razaoPct)
            ? pct(par.razaoPct)
            : 'geral zerado',
      ]),
    ]
      .map(csvEsc)
      .join(';'),
  )
  return [header.map(csvEsc).join(';'), ...rows].join('\n')
}

export const formatarVotos2026 = (n: number): string => Math.round(n).toLocaleString('pt-BR')

export const formatarPct2026 = (n: number, casas = 2): string =>
  `${n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`

export function formatarRazao2026(r: number | null): string {
  if (r == null) return '—'
  return Number.isFinite(r) ? formatarPct2026(r, 0) : 'geral zerado'
}

export const formatarZona2026 = (z: number): string => String(z).padStart(4, '0')

export const formatarSecao2026 = (s: number): string => String(s).padStart(4, '0')
