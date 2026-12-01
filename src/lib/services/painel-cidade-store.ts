import {
  agregarPartidos,
  normalizeMunicipioKey,
  type PainelCidadeCandidato,
  type PainelCidadeDetalhe,
  type PainelCidadeHistorico,
  type PainelCidadeMunicipioOpcao,
  type PainelEleicaoHistorico,
  type PainelHistoricoMatch,
} from '@/lib/painel-cidade'
import {
  encontrarMatchHistorico,
  type EvolucaoAnoCandidato,
  type EvolucaoAnoPayload,
  type MatchEvolucao,
} from '@/lib/evolucao-historica'
import { normalizarSiglaPartido, siglaPartidoDeNumero } from '@/lib/partidos-tse'
import {
  mapaSituacaoConsultaCand,
  situacaoPorSq,
} from '@/lib/services/consulta-cand-situacao-store'
import { populacaoMunicipio } from '@/lib/services/demografia-municipios-store'
import { carregarEvolucaoAno } from '@/lib/services/evolucao-ano-store'
import { carregarVotacaoDeputados2026 } from '@/lib/services/votacao-deputados-2026-store'
import { vagasVereadorPorPopulacao } from '@/lib/vagas-vereador'

function votosNoMunicipio(cand: EvolucaoAnoCandidato, munKey: string): number {
  const mun = cand.municipios.find((m) => normalizeMunicipioKey(m.nome) === munKey)
  return mun?.votos ?? 0
}

function resumoMatchPainel(
  m: MatchEvolucao | null,
  munKey: string,
  situacao = '',
): PainelHistoricoMatch | null {
  if (!m) return null
  return {
    urna: m.candidato.urna,
    cargo: m.candidato.cargo,
    numero: m.candidato.numero,
    votos: votosNoMunicipio(m.candidato, munKey),
    motivo: m.motivo,
    situacao,
  }
}

function montarEleicoes(
  c: PainelCidadeCandidato,
  match2022: PainelHistoricoMatch | null,
  match2024: PainelHistoricoMatch | null,
): PainelEleicaoHistorico[] {
  const lista: PainelEleicaoHistorico[] = [
    {
      ano: c.ano,
      cargo: c.cargo,
      numero: c.numero,
      urna: c.urna,
      votos: c.votos,
      situacao: c.situacao || '',
      atual: true,
    },
  ]
  if (match2024) {
    lista.push({
      ano: '2024',
      cargo: match2024.cargo,
      numero: match2024.numero,
      urna: match2024.urna,
      votos: match2024.votos,
      situacao: match2024.situacao || '',
      motivo: match2024.motivo,
    })
  }
  if (match2022) {
    lista.push({
      ano: '2022',
      cargo: match2022.cargo,
      numero: match2022.numero,
      urna: match2022.urna,
      votos: match2022.votos,
      situacao: match2022.situacao || '',
      motivo: match2022.motivo,
    })
  }
  return lista.sort((a, b) => Number(b.ano) - Number(a.ano))
}

function anexarHistoricoEvolucao(
  candidatos: PainelCidadeCandidato[],
  cands2022: EvolucaoAnoCandidato[],
  cands2024: EvolucaoAnoCandidato[],
  situacao2022PorSq: Map<string, string>,
  situacao2024PorSq: Map<string, string>,
  munKey: string,
): PainelCidadeCandidato[] {
  return candidatos.map((c) => {
    const alvo = {
      nome: c.urna,
      cargo: c.cargo,
      urna: c.urna,
      nomeCivil: c.nome,
      sq: c.sq,
    }
    const raw2022 = encontrarMatchHistorico(alvo, cands2022)
    // 2024 só como histórico de quem está em 2026 (evita parear consigo mesmo).
    const raw2024 =
      c.ano === '2026' ? encontrarMatchHistorico(alvo, cands2024) : null

    const match2022 = resumoMatchPainel(
      raw2022,
      munKey,
      raw2022 ? situacaoPorSq(situacao2022PorSq, raw2022.candidato.sq) : '',
    )
    const match2024 = resumoMatchPainel(
      raw2024,
      munKey,
      raw2024 ? situacaoPorSq(situacao2024PorSq, raw2024.candidato.sq) : '',
    )

    if (!match2022 && !match2024) return c

    const historico: PainelCidadeHistorico = {
      a2022: Boolean(match2022),
      a2024: Boolean(match2024),
      match2022,
      match2024,
      eleicoes: montarEleicoes(c, match2022, match2024),
    }
    return { ...c, historico }
  })
}

function porVotosDesc(a: PainelCidadeCandidato, b: PainelCidadeCandidato): number {
  return b.votos - a.votos || a.urna.localeCompare(b.urna)
}

let cacheSituacao2024: Map<string, string> | null = null

/** Situação municipal 2024 (heurística por município) indexada por sq. */
async function mapaSituacaoMunicipal2024(
  payload: EvolucaoAnoPayload,
): Promise<Map<string, string>> {
  if (cacheSituacao2024) return new Map(cacheSituacao2024)

  const out = new Map<string, string>()
  type Entry = { sq: string; cargo: string; votos: number; munNome: string }
  const porMun = new Map<string, Entry[]>()

  for (const cand of payload.candidatos) {
    if (cand.cargo !== 'Prefeito' && cand.cargo !== 'Vereador') continue
    const top = [...cand.municipios].sort((a, b) => b.votos - a.votos)[0]
    if (!top || top.votos <= 0 || !cand.sq) continue
    const mk = normalizeMunicipioKey(top.nome)
    if (!mk) continue
    const list = porMun.get(mk) ?? []
    list.push({
      sq: cand.sq,
      cargo: cand.cargo,
      votos: top.votos,
      munNome: top.nome,
    })
    porMun.set(mk, list)
  }

  const pops = new Map<string, number | null>()
  const munNomes = [
    ...new Set(
      [...porMun.values()]
        .map((entries) => entries[0]?.munNome)
        .filter((n): n is string => Boolean(n)),
    ),
  ]
  await Promise.all(
    munNomes.map(async (munNome) => {
      pops.set(munNome, await populacaoMunicipio(munNome))
    }),
  )

  for (const entries of porMun.values()) {
    const munNome = entries[0]?.munNome || ''
    const prefeitos = entries
      .filter((e) => e.cargo === 'Prefeito')
      .sort((a, b) => b.votos - a.votos || a.sq.localeCompare(b.sq))
    if (prefeitos[0]) out.set(prefeitos[0].sq, 'ELEITO')
    for (const p of prefeitos.slice(1)) out.set(p.sq, 'NÃO ELEITO')

    const vereadores = entries
      .filter((e) => e.cargo === 'Vereador')
      .sort((a, b) => b.votos - a.votos || a.sq.localeCompare(b.sq))
    if (vereadores.length === 0) continue
    const pop = pops.get(munNome) ?? null
    const vagas = pop != null ? vagasVereadorPorPopulacao(pop) : 0
    const eleitos = vagas > 0 ? Math.min(vagas, vereadores.length) : 0
    for (let i = 0; i < vereadores.length; i++) {
      out.set(vereadores[i].sq, i < eleitos ? 'ELEITO' : 'NÃO ELEITO')
    }
  }

  cacheSituacao2024 = out
  return new Map(out)
}

async function linhas2026NoMunicipio(munKey: string): Promise<{
  codigo: string
  nome: string
  candidatos: PainelCidadeCandidato[]
}> {
  const payload = await carregarVotacaoDeputados2026()
  const mi = payload.municipios.findIndex((m) => normalizeMunicipioKey(m.nome) === munKey)
  if (mi < 0) {
    return { codigo: '', nome: '', candidatos: [] }
  }
  const mun = payload.municipios[mi]
  const totais = new Array<number>(payload.candidatos.length).fill(0)
  for (const [, c, votos] of payload.votos) {
    if (votos > 0 && c >= 0 && c < totais.length) totais[c] += votos
  }

  const candidatos: PainelCidadeCandidato[] = []
  for (const [m, c, votos] of payload.votos) {
    if (m !== mi || votos <= 0) continue
    const cand = payload.candidatos[c]
    if (!cand) continue
    candidatos.push({
      urna: cand.urna,
      nome: cand.nome,
      numero: cand.numero,
      partido: normalizarSiglaPartido(cand.partido || siglaPartidoDeNumero(cand.numero)),
      situacao: cand.situacao || '',
      votos,
      votosTotal: totais[c] ?? 0,
      sq: cand.sq || '',
      cargo: cand.cargo,
      ano: '2026',
    })
  }
  return { codigo: mun.codigo, nome: mun.nome, candidatos }
}

async function linhas2024NoMunicipio(
  munKey: string,
  situacaoOficial?: Map<string, string>,
): Promise<{
  codigo: string
  nome: string
  candidatos: PainelCidadeCandidato[]
}> {
  const payload = await carregarEvolucaoAno(2024)
  let codigo = ''
  let nome = ''
  const candidatos: PainelCidadeCandidato[] = []

  for (const cand of payload.candidatos) {
    if (cand.cargo !== 'Prefeito' && cand.cargo !== 'Vereador') continue
    const mun = cand.municipios.find((m) => normalizeMunicipioKey(m.nome) === munKey)
    if (!mun || mun.votos <= 0) continue
    if (!codigo) {
      codigo = mun.codigo
      nome = mun.nome
    }
    candidatos.push({
      urna: cand.urna,
      nome: cand.urna,
      numero: cand.numero,
      partido: siglaPartidoDeNumero(cand.numero),
      situacao: situacaoOficial ? situacaoPorSq(situacaoOficial, cand.sq) : '',
      votos: mun.votos,
      sq: cand.sq || '',
      cargo: cand.cargo,
      ano: '2024',
    })
  }

  // Fallback heurístico só quando a consulta_cand não trouxe situação.
  const semSit = candidatos.filter((c) => !c.situacao)
  if (semSit.length > 0) {
    const prefeitos = semSit.filter((c) => c.cargo === 'Prefeito').sort(porVotosDesc)
    for (let i = 0; i < prefeitos.length; i++) {
      prefeitos[i].situacao = i === 0 ? 'ELEITO' : 'NÃO ELEITO'
    }

    const vereadores = semSit.filter((c) => c.cargo === 'Vereador').sort(porVotosDesc)
    if (vereadores.length > 0 && nome) {
      const pop = await populacaoMunicipio(nome)
      const vagas = pop != null ? vagasVereadorPorPopulacao(pop) : 0
      const eleitos = vagas > 0 ? Math.min(vagas, vereadores.length) : 0
      for (let i = 0; i < vereadores.length; i++) {
        vereadores[i].situacao = i < eleitos ? 'ELEITO' : 'NÃO ELEITO'
      }
    }
  }

  return { codigo, nome, candidatos }
}

export async function listarMunicipiosPainel(): Promise<PainelCidadeMunicipioOpcao[]> {
  const map = new Map<string, PainelCidadeMunicipioOpcao>()

  try {
    const dep = await carregarVotacaoDeputados2026()
    for (const m of dep.municipios) {
      const key = normalizeMunicipioKey(m.nome)
      if (!key) continue
      map.set(key, { nome: m.nome, codigo: m.codigo })
    }
  } catch {
    /* base 2026 opcional se só houver 2024 */
  }

  try {
    const e24 = await carregarEvolucaoAno(2024)
    for (const c of e24.candidatos) {
      for (const m of c.municipios) {
        const key = normalizeMunicipioKey(m.nome)
        if (!key || map.has(key)) continue
        map.set(key, { nome: m.nome, codigo: m.codigo })
      }
    }
  } catch {
    /* ignore */
  }

  return [...map.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

export async function carregarPainelCidade(municipio: string): Promise<PainelCidadeDetalhe | null> {
  const munKey = normalizeMunicipioKey(municipio)
  if (!munKey) return null

  const [sit2022Oficial, sit2024Oficial, evo2022, evo2024] = await Promise.all([
    mapaSituacaoConsultaCand(2022),
    mapaSituacaoConsultaCand(2024),
    carregarEvolucaoAno(2022),
    carregarEvolucaoAno(2024),
  ])

  // Heurística municipal só como reforço quando a consulta_cand não cobre o sq.
  const sit2024Heuristica = await mapaSituacaoMunicipal2024(evo2024)
  const situacao2024PorSq = new Map(sit2024Heuristica)
  for (const [sq, sit] of sit2024Oficial) situacao2024PorSq.set(sq, sit)

  const [r2026, r2024] = await Promise.all([
    linhas2026NoMunicipio(munKey),
    linhas2024NoMunicipio(munKey, situacao2024PorSq),
  ])

  const nome = r2026.nome || r2024.nome
  const codigo = r2026.codigo || r2024.codigo
  if (!nome) return null

  const federal2026 = anexarHistoricoEvolucao(
    r2026.candidatos.filter((c) => /federal/i.test(c.cargo)).sort(porVotosDesc),
    evo2022.candidatos,
    evo2024.candidatos,
    sit2022Oficial,
    situacao2024PorSq,
    munKey,
  )
  const estadual2026 = anexarHistoricoEvolucao(
    r2026.candidatos.filter((c) => /estadual/i.test(c.cargo)).sort(porVotosDesc),
    evo2022.candidatos,
    evo2024.candidatos,
    sit2022Oficial,
    situacao2024PorSq,
    munKey,
  )
  const prefeito2024 = anexarHistoricoEvolucao(
    r2024.candidatos.filter((c) => c.cargo === 'Prefeito').sort(porVotosDesc),
    evo2022.candidatos,
    evo2024.candidatos,
    sit2022Oficial,
    situacao2024PorSq,
    munKey,
  )
  const vereador2024 = anexarHistoricoEvolucao(
    r2024.candidatos.filter((c) => c.cargo === 'Vereador').sort(porVotosDesc),
    evo2022.candidatos,
    evo2024.candidatos,
    sit2022Oficial,
    situacao2024PorSq,
    munKey,
  )

  const todos = [...r2026.candidatos, ...r2024.candidatos]

  return {
    municipio: nome,
    codigo,
    cargos: { federal2026, estadual2026, prefeito2024, vereador2024 },
    partidos: {
      '2026': agregarPartidos(
        todos,
        (c) => c.ano === '2026' && /deputado/i.test(c.cargo),
      ),
      '2024': agregarPartidos(
        todos,
        (c) =>
          c.ano === '2024' &&
          (c.cargo === 'Vereador' || c.cargo === 'Prefeito'),
      ),
    },
  }
}
