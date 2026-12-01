/** Tipos e matching para evolução eleitoral 2022 → 2024 → 2026. */

export type AnoEvolucaoHistorica = 2022 | 2024

export type EvolucaoAnoMunicipio = {
  codigo: string
  nome: string
  votos: number
}

export type EvolucaoAnoCandidato = {
  cargo: string
  numero: string
  urna: string
  sq: string
  totalVotos: number
  municipios: EvolucaoAnoMunicipio[]
}

export type EvolucaoAnoPayload = {
  meta: {
    ano: number
    uf: string
    fonte: string
    geradoEm: string
    linhasLidas: number
    candidatos: number
  }
  candidatos: EvolucaoAnoCandidato[]
}

/** @deprecated aliases */
export type Evolucao2022Municipio = EvolucaoAnoMunicipio
export type Evolucao2022Candidato = EvolucaoAnoCandidato
export type Evolucao2022Payload = EvolucaoAnoPayload

export type MatchEvolucao = {
  candidato: EvolucaoAnoCandidato
  score: number
  motivo: 'urna' | 'civil' | 'parcial'
}

/** Alvo 2026: nunca usar número de urna para parear. */
export type AlvoMatch2026 = {
  nome: string
  cargo: string
  urna?: string | null
  nomeCivil?: string | null
  sq?: string | null
}

export function normalizeNomeHistorico(t: string): string {
  return String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Sobrenomes/termos fracos demais para sozinhos identificar a pessoa. */
const TOKENS_FRACOS = new Set([
  'silva',
  'santos',
  'oliveira',
  'souza',
  'sousa',
  'lima',
  'costa',
  'pereira',
  'ferreira',
  'alves',
  'rodrigues',
  'almeida',
  'nascimento',
  'araujo',
  'ribeiro',
  'fernandes',
  'carvalho',
  'gomes',
  'martins',
  'araujo',
  'barbosa',
  'neto',
  'filho',
  'junior',
  'sobrinho',
  'maria',
  'jose',
  'antonio',
  'francisco',
])

/** Títulos de urna (CEL, DR…) não identificam a pessoa e não podem ser âncora. */
const TITULOS_URNA = new Set([
  'cel',
  'coronel',
  'dr',
  'dra',
  'doutor',
  'doutora',
  'prof',
  'profa',
  'professor',
  'professora',
  'pastor',
  'pastora',
  'padre',
  'frei',
  'dom',
  'eng',
  'engenheiro',
  'engenheira',
  'sargento',
  'capitao',
  'major',
  'tenente',
  'general',
  'delegado',
  'delegada',
])

function tokensSignificativos(nome: string): string[] {
  const stop = new Set(['de', 'da', 'do', 'das', 'dos', 'e'])
  return normalizeNomeHistorico(nome)
    .split(' ')
    .filter((t) => t.length >= 3 && !stop.has(t))
}

function tokensSemTitulo(nome: string): string[] {
  return tokensSignificativos(nome).filter((t) => !TITULOS_URNA.has(t))
}

function tokensFortes(nome: string): string[] {
  return tokensSemTitulo(nome).filter((t) => !TOKENS_FRACOS.has(t))
}

function nomesAlvo(alvo: AlvoMatch2026): { urna: string; civil: string; exibicao: string } {
  // Urna/exibição sem título: "CEL CARLOS AUGUSTO" → "carlos augusto"
  return {
    urna: tokensSemTitulo(alvo.urna || '').join(' '),
    civil: normalizeNomeHistorico(alvo.nomeCivil || ''),
    exibicao: tokensSemTitulo(alvo.nome || '').join(' '),
  }
}

/**
 * Tokens que precisam aparecer no nome histórico (evita falso positivo por sobrenome).
 * Ex.: urna GEORGIANO → exige "georgiano"; ÁTILA LIRA → exige ambos.
 * Títulos (CEL, DR…) são ignorados.
 */
function ancorasObrigatorias(alvo: AlvoMatch2026): string[] {
  const { urna, civil, exibicao } = nomesAlvo(alvo)
  const tu = tokensSemTitulo(urna)
  if (tu.length === 1 && tu[0].length >= 4) return tu
  if (tu.length >= 2) return tu

  const te = tokensSemTitulo(exibicao)
  if (te.length === 1 && te[0].length >= 4) return te
  if (te.length >= 2) return te

  const tc = tokensFortes(civil)
  if (tc.length >= 1) return [tc[0]]
  const fracos = tokensSemTitulo(civil)
  return fracos[0] ? [fracos[0]] : []
}

function contemAncoras(nHist: string, ancoras: string[]): boolean {
  if (ancoras.length === 0) return false
  const hist = new Set(tokensSignificativos(nHist))
  return ancoras.every((a) => hist.has(a))
}

function ehPrefixoOuContido(a: string, b: string): boolean {
  if (!a || !b) return false
  if (a === b) return true
  if (a.length >= 4 && (b.startsWith(a + ' ') || b.includes(' ' + a + ' ') || b.endsWith(' ' + a))) {
    return true
  }
  if (b.length >= 4 && (a.startsWith(b + ' ') || a.includes(' ' + b + ' ') || a.endsWith(' ' + b))) {
    return true
  }
  return false
}

/**
 * Prefixo curto de urna ("Ana Paula") não pode casar com urna histórica mais longa
 * só porque compartilha o prenome. Sobrenomes extras (mesmo comuns: Pereira, Sousa…)
 * precisam aparecer no nome civil do candidato 2026.
 */
function prefixoUrnaConfirmadoPorCivil(nHist: string, nomeCurto: string, civil: string): boolean {
  if (!nomeCurto || nomeCurto === nHist) return true
  if (!ehPrefixoOuContido(nomeCurto, nHist)) return false
  if (!civil) return false

  const curtoSet = new Set(tokensSignificativos(nomeCurto))
  const extras = tokensSignificativos(nHist).filter((t) => !curtoSet.has(t))
  if (extras.length === 0) return true

  const civilSet = new Set(tokensSignificativos(civil))
  // Exige todos os sobrenomes extras no civil — "fraco" não é passe livre.
  return extras.every((t) => civilSet.has(t))
}

/**
 * Pareia candidato 2026 a um registro histórico só por identidade de pessoa
 * (urna / nome civil) — nunca por número de urna.
 * Exige o nome distintivo (âncora) para não confundir sobrenomes comuns.
 */
export function scoreMatchHistorico(
  alvo: AlvoMatch2026,
  c: Pick<EvolucaoAnoCandidato, 'urna' | 'cargo'>,
): { score: number; motivo: MatchEvolucao['motivo'] } | null {
  const nHist = normalizeNomeHistorico(c.urna)
  if (!nHist) return null

  const { urna, civil, exibicao } = nomesAlvo(alvo)
  const mesmoCargo = c.cargo === alvo.cargo
  const bonusCargo = mesmoCargo ? 6 : 0

  // Nome civil idêntico ao histórico confirma a pessoa mesmo com urna artística
  // (ex.: 2026 "DRAGA ALANA" ↔ 2024 "EDUARDO DA SILVA OLIVEIRA").
  if (civil && civil === nHist) {
    return { score: Math.min(100, 96 + bonusCargo), motivo: 'civil' }
  }

  const ancoras = ancorasObrigatorias(alvo)
  if (!contemAncoras(nHist, ancoras)) return null

  if (civil && ehPrefixoOuContido(civil, nHist)) {
    // Civil curto contido em urna longa ainda exige sobrenomes alinhados.
    if (prefixoUrnaConfirmadoPorCivil(nHist, civil, civil)) {
      return { score: Math.min(100, 96 + bonusCargo), motivo: 'civil' }
    }
  }

  if (urna && (urna === nHist || ehPrefixoOuContido(urna, nHist))) {
    const tokensHist = tokensSignificativos(nHist)
    const tokensUrna = tokensSignificativos(urna)
    if (tokensUrna.length === 1) {
      if (
        tokensHist[0] === tokensUrna[0] &&
        tokensUrna[0].length >= 4 &&
        (urna === nHist || prefixoUrnaConfirmadoPorCivil(nHist, urna, civil))
      ) {
        return { score: Math.min(100, 88 + bonusCargo), motivo: 'urna' }
      }
    } else if (urna === nHist || prefixoUrnaConfirmadoPorCivil(nHist, urna, civil)) {
      return { score: Math.min(100, 94 + bonusCargo), motivo: 'urna' }
    }
  }

  if (exibicao && exibicao !== urna && (exibicao === nHist || ehPrefixoOuContido(exibicao, nHist))) {
    const tokensEx = tokensSignificativos(exibicao)
    const tokensHist = tokensSignificativos(nHist)
    if (tokensEx.length === 1) {
      if (
        tokensHist[0] === tokensEx[0] &&
        tokensEx[0].length >= 4 &&
        (exibicao === nHist || prefixoUrnaConfirmadoPorCivil(nHist, exibicao, civil))
      ) {
        return { score: Math.min(100, 84 + bonusCargo), motivo: 'urna' }
      }
    } else if (exibicao === nHist || prefixoUrnaConfirmadoPorCivil(nHist, exibicao, civil)) {
      return { score: Math.min(100, 90 + bonusCargo), motivo: 'urna' }
    }
  }

  // "Francisca Ana Paula…" ≠ "Ana Paula": prenome inicial do histórico
  // que não existe no alvo indica outra pessoa.
  const conhecidosAlvo = new Set(
    [civil, urna, exibicao].filter(Boolean).flatMap((n) => tokensSignificativos(n)),
  )
  const histTokens = tokensSignificativos(nHist)
  const prenomeHist = histTokens[0]
  const prenomesUrna = new Set(tokensSignificativos(urna || exibicao).slice(0, 2))
  if (
    prenomeHist &&
    prenomeHist.length >= 4 &&
    !TOKENS_FRACOS.has(prenomeHist) &&
    !conhecidosAlvo.has(prenomeHist) &&
    histTokens.slice(1).some((t) => prenomesUrna.has(t))
  ) {
    return null
  }

  // Parcial: exige sobrenome além do prenome da urna (não basta Ana+Paula+Araujo).
  const fontes = [civil, urna, exibicao].filter(Boolean)
  let melhorParcial: { score: number; motivo: MatchEvolucao['motivo'] } | null = null
  const tu = new Set(histTokens)
  const prenomesAlvo = new Set([
    ...tokensSignificativos(urna || exibicao).slice(0, 2),
    ...tokensSignificativos(civil).slice(0, 2),
  ])

  for (const fonte of fontes) {
    const ta = tokensSignificativos(fonte)
    const taFortes = tokensFortes(fonte)
    const sobrenomes = taFortes.filter((t) => !prenomesAlvo.has(t))
    if (sobrenomes.length < 1) continue
    const hitSobrenomes = sobrenomes.filter((t) => tu.has(t)).length
    if (hitSobrenomes < 1) continue
    const hit = ta.filter((t) => tu.has(t)).length
    if (hit < 2) continue
    const ratio = hit / Math.max(ta.length, tu.size)
    if (ratio < 0.55) continue
    const score = Math.min(100, 72 + Math.round(ratio * 22) + bonusCargo + hitSobrenomes * 3)
    if (!melhorParcial || score > melhorParcial.score) {
      melhorParcial = { score, motivo: 'parcial' }
    }
  }

  if (civil) {
    const tc = tokensSignificativos(civil)
    const sobrenomesCivil = tokensFortes(civil).filter((t) => !prenomesAlvo.has(t))
    const ultimo = tc[tc.length - 1]
    // Primeiro+último só vale se o último for sobrenome presente no histórico.
    if (
      tc.length >= 3 &&
      sobrenomesCivil.length >= 1 &&
      tu.has(tc[0]) &&
      ultimo &&
      tu.has(ultimo) &&
      sobrenomesCivil.some((t) => tu.has(t))
    ) {
      const score = Math.min(100, 82 + bonusCargo)
      if (!melhorParcial || score > melhorParcial.score) {
        melhorParcial = { score, motivo: 'civil' }
      }
    }
  }

  return melhorParcial
}

/** @deprecated use scoreMatchHistorico */
export const scoreMatch2022 = scoreMatchHistorico

export function encontrarMatchHistorico(
  alvo: AlvoMatch2026,
  candidatos: EvolucaoAnoCandidato[],
): MatchEvolucao | null {
  let melhor: MatchEvolucao | null = null
  for (const c of candidatos) {
    const r = scoreMatchHistorico(alvo, c)
    if (!r) continue
    if (!melhor || r.score > melhor.score) {
      melhor = { candidato: c, score: r.score, motivo: r.motivo }
    }
  }
  return melhor && melhor.score >= 70 ? melhor : null
}

/** @deprecated use encontrarMatchHistorico */
export const encontrarMatch2022 = encontrarMatchHistorico

export type MunicipioEvolucao = {
  codigo: string
  nome: string
  votos2022: number
  votos2024: number
  votos2026: number
  /** Variação principal: 2026 − 2022 (quando houver 2022); senão 2026 − 2024. */
  delta: number
  pct: number | null
  delta2024: number
  pct2024: number | null
}

function mapaPorNome(munis: EvolucaoAnoMunicipio[]): Map<string, EvolucaoAnoMunicipio> {
  const map = new Map<string, EvolucaoAnoMunicipio>()
  for (const m of munis) map.set(normalizeNomeHistorico(m.nome), m)
  return map
}

function variacao(atual: number, base: number): { delta: number; pct: number | null } {
  const delta = atual - base
  const pct = base > 0 ? (delta / base) * 100 : atual > 0 ? null : 0
  return { delta, pct }
}

export function compararMunicipiosEvolucao(
  munis2026: { codigo: string; nome: string; votos: number }[],
  munis2022: EvolucaoAnoMunicipio[] = [],
  munis2024: EvolucaoAnoMunicipio[] = [],
): MunicipioEvolucao[] {
  const map22 = mapaPorNome(munis2022)
  const map24 = mapaPorNome(munis2024)
  const map26 = new Map<string, { codigo: string; nome: string; votos: number }>()
  for (const m of munis2026) {
    map26.set(normalizeNomeHistorico(m.nome), m)
  }

  // União 2022 ∪ 2024 ∪ 2026 — inclui queda a zero e municípios só no histórico.
  const chaves = new Set<string>([
    ...map26.keys(),
    ...map22.keys(),
    ...map24.keys(),
  ])

  const linhas: MunicipioEvolucao[] = []
  for (const key of chaves) {
    const m26 = map26.get(key)
    const m22 = map22.get(key)
    const m24 = map24.get(key)
    const votos2022 = m22?.votos ?? 0
    const votos2024 = m24?.votos ?? 0
    const votos2026 = m26?.votos ?? 0
    if (votos2022 === 0 && votos2024 === 0 && votos2026 === 0) continue

    const vs22 = variacao(votos2026, votos2022)
    const vs24 = variacao(votos2026, votos2024)
    const principal = votos2022 > 0 || munis2022.length === 0 ? vs22 : vs24
    linhas.push({
      codigo: m26?.codigo || m22?.codigo || m24?.codigo || key,
      nome: m26?.nome || m22?.nome || m24?.nome || key,
      votos2022,
      votos2024,
      votos2026,
      delta: principal.delta,
      pct: principal.pct,
      delta2024: vs24.delta,
      pct2024: vs24.pct,
    })
  }
  return linhas
}

export function formatarDeltaVotos(delta: number): string {
  const abs = Math.abs(delta).toLocaleString('pt-BR')
  if (delta > 0) return `+${abs}`
  if (delta < 0) return `−${abs}`
  return '0'
}

export function formatarDeltaPct(pct: number | null): string {
  if (pct == null) return 'novo'
  const abs = Math.abs(pct).toLocaleString('pt-BR', {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  })
  if (pct > 0) return `+${abs}%`
  if (pct < 0) return `−${abs}%`
  return '0,0%'
}

export function resumoMatch(match: MatchEvolucao | null) {
  if (!match) return null
  return {
    score: match.score,
    motivo: match.motivo,
    candidato: {
      urna: match.candidato.urna,
      numero: match.candidato.numero,
      cargo: match.candidato.cargo,
      sq: match.candidato.sq,
      totalVotos: match.candidato.totalVotos,
    },
  }
}
