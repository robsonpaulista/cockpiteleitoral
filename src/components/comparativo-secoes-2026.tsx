'use client'

import { Fragment, useMemo, useState, type ReactNode } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  CheckSquare,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Download,
  Layers,
  MapPin,
  Scale,
  Search,
  Trophy,
  X,
  Zap,
} from 'lucide-react'
import {
  FAIXAS_DIFERENCA_2026,
  compararSecoes2026,
  formatarPct2026,
  formatarRazao2026 as formatarRazao,
  formatarSecao2026,
  formatarVotos2026,
  parNaFaixa2026,
  parSecao2026,
  razaoPct2026,
  secoesComparadasParaCsv2026,
  valorFaixa2026,
  type FaixaDiferenca2026,
  type LinhaSecaoComparada2026,
  type ModoFaixa2026,
  type ParSecao2026,
  type ResultadoSecao2026Payload,
  type ResultadoSecao2026SecaoMulti,
} from '@/lib/resultado-secao-2026'
import {
  baixarCsv,
  corCandidato,
  corCandidatoTexto,
  corTextoSobreCandidato,
  nomeProprio,
  normalizarTexto,
} from '@/lib/comparativo-ui'
import { CandidatoAvatar } from '@/components/candidato-avatar'
import { ComparativoDonut, CORES_FAIXA_DONUT } from '@/components/comparativo-donut'

type CampoOrdem = 'dif' | 'margem' | 'razao'
type OrdemSecoes = 'bairro' | 'total' | `c${number}` | `${CampoOrdem}-${'asc' | 'desc'}-${number}`
/** Ordenação da lista de bairros (agregado), independente da ordem das seções. */
type SortKeyBairro = 'nome' | 'dif' | 'total' | `c${number}`
type SortDir = 'asc' | 'desc'
/** `geral` = geral à frente de todos; `p{n}` = parceiro n à frente; `e{n}` = empate com o parceiro n. */
type FiltroLider = 'todos' | 'geral' | `p${number}` | `e${number}`
type FaixaCustom = { min: string; max: string }

type FiltroPar = {
  p: number
  selecionadas: FaixaDiferenca2026[]
  min: number | null
  max: number | null
  ativo: boolean
}

/** Bairro com as seções que passaram nos filtros, na ordem escolhida. */
type GrupoBairro = {
  key: string
  municipioNome: string
  bairro: string
  zonas: number[]
  secoes: LinhaSecaoComparada2026[]
  votos: number[]
  pares: ParSecao2026[]
}

/** Bairros por página. */
const PAGE_SIZE = 30
const ORDEM_PADRAO: OrdemSecoes = 'dif-asc-1'

const somarVotos = (linhas: LinhaSecaoComparada2026[], n: number): number[] => {
  const votos = Array.from({ length: n }, () => 0)
  for (const l of linhas) l.votos.forEach((v, i) => (votos[i] += v))
  return votos
}

const paresDe = (votos: number[]): ParSecao2026[] => votos.slice(1).map((v) => parSecao2026(votos[0] ?? 0, v))

function rotuloBairroForte(g: GrupoBairro): string {
  const bairro = g.bairro?.trim() || 'Sem bairro'
  return `${bairro} (${g.municipioNome})`
}

function rotuloSecaoComLocal(l: LinhaSecaoComparada2026): string {
  const secao = `Seção ${formatarSecao2026(l.secao)}`
  const local = l.localNome?.trim()
  if (!local) return secao
  return `${secao} · ${local}`
}

/** Agrupa por município + bairro mantendo a ordem em que os bairros aparecem nas seções ordenadas. */
function agruparPorBairro(linhas: LinhaSecaoComparada2026[], n: number): GrupoBairro[] {
  const mapa = new Map<string, LinhaSecaoComparada2026[]>()
  for (const l of linhas) {
    const key = `${l.municipioCodigo}|${l.bairro}`
    const lista = mapa.get(key)
    if (lista) lista.push(l)
    else mapa.set(key, [l])
  }
  return [...mapa.entries()].map(([key, secoes]) => {
    const votos = somarVotos(secoes, n)
    return {
      key,
      municipioNome: secoes[0].municipioNome,
      bairro: secoes[0].bairro,
      zonas: [...new Set(secoes.map((s) => s.zona))].sort((a, b) => a - b),
      secoes,
      votos,
      pares: paresDe(votos),
    }
  })
}

type Props = {
  payload: ResultadoSecao2026Payload
  secoes: ResultadoSecao2026SecaoMulti[]
  indices: number[]
  escopoLabel: string
}

function numeroOuNull(t: string): number | null {
  const v = Number(t.replace(',', '.'))
  return t.trim() === '' || Number.isNaN(v) ? null : v
}

const ultimoNumero = (v: string): number => Number(/(\d+)$/.exec(v)?.[1] ?? 0)

function passaPar(l: LinhaSecaoComparada2026, f: FiltroPar, modo: ModoFaixa2026): boolean {
  if (!f.ativo) return true
  const par = l.pares[f.p - 1]
  if (!par) return true
  if (f.min != null || f.max != null) {
    if (!par.total) return false
    const v = valorFaixa2026(par, modo)
    if (Number.isNaN(v)) return false
    if (f.min != null && v < f.min) return false
    if (f.max != null && v > f.max) return false
    return true
  }
  return f.selecionadas.some((faixa) => parNaFaixa2026(par, faixa, modo))
}

function passaLider(l: LinhaSecaoComparada2026, filtro: FiltroLider): boolean {
  if (filtro === 'todos') return true
  if (filtro === 'geral') return l.pares.every((par) => par.lider === 0)
  const par = l.pares[Number(filtro.slice(1)) - 1]
  if (!par) return true
  return filtro.startsWith('p') ? par.lider === 1 : par.total > 0 && par.lider == null
}

function valorOrdem(par: ParSecao2026, campo: CampoOrdem): number | null {
  if (!par.total) return null
  if (campo === 'dif') return par.diferenca
  if (campo === 'margem') return par.margemPct
  return par.razaoPct
}

function ordenar(linhas: LinhaSecaoComparada2026[], ordem: OrdemSecoes): LinhaSecaoComparada2026[] {
  const porLocal = (a: LinhaSecaoComparada2026, b: LinhaSecaoComparada2026) =>
    a.municipioNome.localeCompare(b.municipioNome, 'pt-BR') ||
    a.bairro.localeCompare(b.bairro, 'pt-BR') ||
    a.zona - b.zona ||
    a.secao - b.secao
  const soma = (l: LinhaSecaoComparada2026) => l.votos.reduce((x, y) => x + y, 0)
  if (ordem === 'bairro') return [...linhas].sort(porLocal)
  if (ordem === 'total') return [...linhas].sort((a, b) => soma(b) - soma(a) || porLocal(a, b))
  if (ordem.startsWith('c')) {
    const i = Number(ordem.slice(1))
    return [...linhas].sort((a, b) => (b.votos[i] ?? 0) - (a.votos[i] ?? 0) || porLocal(a, b))
  }
  const [campo, dir, ps] = ordem.split('-') as [CampoOrdem, 'asc' | 'desc', string]
  const k = Number(ps) - 1
  const asc = dir === 'asc'
  const valores = new Map(linhas.map((l) => [l.key, l.pares[k] ? valorOrdem(l.pares[k], campo) : null]))
  return [...linhas].sort((a, b) => {
    const va = valores.get(a.key) ?? null
    const vb = valores.get(b.key) ?? null
    if (va == null || vb == null) return Number(va == null) - Number(vb == null) || porLocal(a, b)
    return (asc ? va - vb : vb - va) || (asc ? soma(b) - soma(a) : 0) || porLocal(a, b)
  })
}

function defaultDirBairro(key: SortKeyBairro): SortDir {
  return key === 'nome' ? 'asc' : 'desc'
}

function ordenarGrupos(grupos: GrupoBairro[], key: SortKeyBairro, dir: SortDir): GrupoBairro[] {
  const mul = dir === 'asc' ? 1 : -1
  const porNome = (a: GrupoBairro, b: GrupoBairro) =>
    a.municipioNome.localeCompare(b.municipioNome, 'pt-BR') ||
    (a.bairro || '').localeCompare(b.bairro || '', 'pt-BR')

  return [...grupos].sort((a, b) => {
    if (key === 'nome') {
      return (
        mul *
          ((a.bairro || '').localeCompare(b.bairro || '', 'pt-BR') ||
            a.municipioNome.localeCompare(b.municipioNome, 'pt-BR')) ||
        0
      )
    }
    if (key === 'total') {
      const sa = a.votos.reduce((x, y) => x + y, 0)
      const sb = b.votos.reduce((x, y) => x + y, 0)
      return mul * (sa - sb) || porNome(a, b)
    }
    if (key === 'dif') {
      const da = a.pares[0]?.total ? Math.abs(a.pares[0].diferenca) : null
      const db = b.pares[0]?.total ? Math.abs(b.pares[0].diferenca) : null
      if (da == null || db == null) return Number(da == null) - Number(db == null) || porNome(a, b)
      return mul * (da - db) || porNome(a, b)
    }
    if (key.startsWith('c')) {
      const i = Number(key.slice(1))
      return mul * ((a.votos[i] ?? 0) - (b.votos[i] ?? 0)) || porNome(a, b)
    }
    return porNome(a, b)
  })
}

/** Mesmo critério/direção do nível bairro, aplicado às seções dentro do grupo. */
function ordenarSecoesNoGrupo(
  secoes: LinhaSecaoComparada2026[],
  key: SortKeyBairro,
  dir: SortDir,
): LinhaSecaoComparada2026[] {
  const mul = dir === 'asc' ? 1 : -1
  const porSecao = (a: LinhaSecaoComparada2026, b: LinhaSecaoComparada2026) =>
    a.zona - b.zona ||
    a.secao - b.secao ||
    a.localNome.localeCompare(b.localNome, 'pt-BR')

  return [...secoes].sort((a, b) => {
    if (key === 'nome') {
      return (
        mul *
          (a.secao - b.secao ||
            a.zona - b.zona ||
            a.localNome.localeCompare(b.localNome, 'pt-BR')) ||
        0
      )
    }
    if (key === 'total') {
      const sa = a.votos.reduce((x, y) => x + y, 0)
      const sb = b.votos.reduce((x, y) => x + y, 0)
      return mul * (sa - sb) || porSecao(a, b)
    }
    if (key === 'dif') {
      const da = a.pares[0]?.total ? Math.abs(a.pares[0].diferenca) : null
      const db = b.pares[0]?.total ? Math.abs(b.pares[0].diferenca) : null
      if (da == null || db == null) return Number(da == null) - Number(db == null) || porSecao(a, b)
      return mul * (da - db) || porSecao(a, b)
    }
    if (key.startsWith('c')) {
      const i = Number(key.slice(1))
      return mul * ((a.votos[i] ?? 0) - (b.votos[i] ?? 0)) || porSecao(a, b)
    }
    return porSecao(a, b)
  })
}

function SortThBairro({
  label,
  active,
  dir,
  align = 'left',
  onClick,
}: {
  label: ReactNode
  active: boolean
  dir: SortDir
  align?: 'left' | 'right'
  onClick: () => void
}) {
  const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown
  return (
    <th className={`px-3 py-2.5 font-semibold ${align === 'right' ? 'text-right' : ''}`}>
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 uppercase tracking-wide transition hover:text-graphite ${
          align === 'right' ? 'flex-row-reverse' : ''
        } ${active ? 'text-graphite' : 'text-ck-muted'}`}
      >
        {label}
        <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-yellow' : 'opacity-50'}`} />
      </button>
    </th>
  )
}

export function ComparativoSecoes2026({ payload, secoes, indices, escopoLabel }: Props) {
  const [modo, setModo] = useState<ModoFaixa2026>('votos')
  /** Chaves `${parceiro}|${faixa.id}`. */
  const [faixasSel, setFaixasSel] = useState<Set<string>>(() => new Set())
  const [custom, setCustom] = useState<Record<number, FaixaCustom>>({})
  const [filtroLiderSel, setFiltroLider] = useState<FiltroLider>('todos')
  const [ordemSel, setOrdem] = useState<OrdemSecoes>(ORDEM_PADRAO)
  const [sortKeyBairro, setSortKeyBairro] = useState<SortKeyBairro>('nome')
  const [sortDirBairro, setSortDirBairro] = useState<SortDir>('asc')
  const [busca, setBusca] = useState<string>('')
  const [limite, setLimite] = useState<number>(PAGE_SIZE)
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set())
  /** Chaves das seções marcadas (`LinhaSecaoComparada2026.key`). */
  const [marcadas, setMarcadas] = useState<Set<string>>(() => new Set())
  const [somenteMarcadasSel, setSomenteMarcadas] = useState<boolean>(false)
  /** No mobile, a lista de bairros só aparece após o CTA. */
  const [explorarMobile, setExplorarMobile] = useState(false)

  const candidatos = useMemo(() => indices.map((i) => payload.candidatos[i]), [indices, payload])
  const n = candidatos.length
  /** Diferença só faz sentido visual com exatamente 2 candidatos. */
  const mostrarDiff = n === 2
  const parceiros = useMemo(() => Array.from({ length: Math.max(0, n - 1) }, (_, i) => i + 1), [n])
  const linhas = useMemo(() => compararSecoes2026(payload, secoes, indices), [payload, secoes, indices])
  const comMunicipio = useMemo(() => new Set(linhas.map((l) => l.municipioCodigo)).size > 1, [linhas])
  const faixas = FAIXAS_DIFERENCA_2026[modo]

  const filtroLider: FiltroLider = ultimoNumero(filtroLiderSel) < n ? filtroLiderSel : 'todos'
  const ordem: OrdemSecoes = ultimoNumero(ordemSel) < n ? ordemSel : ORDEM_PADRAO
  const primeiroNome = (i: number) => nomeProprio(candidatos[i].nome).split(' ')[0]
  const nomeGeral = primeiroNome(0)
  const unidade = modo === 'votos' ? 'votos de diferença' : modo === 'pct' ? '% de diferença' : `% dos votos de ${nomeGeral}`

  const termo = normalizarTexto(busca.trim())
  const somenteMarcadas = somenteMarcadasSel && marcadas.size > 0
  const base = useMemo(
    () =>
      linhas.filter(
        (l) =>
          (!somenteMarcadas || marcadas.has(l.key)) &&
          passaLider(l, filtroLider) &&
          (!termo ||
            normalizarTexto(
              `${l.municipioNome} ${l.bairro} ${formatarSecao2026(l.secao)} ${l.secao} ${l.localNome}`,
            ).includes(termo)),
      ),
    [linhas, termo, filtroLider, somenteMarcadas, marcadas],
  )

  const filtrosPar = useMemo<FiltroPar[]>(
    () =>
      parceiros.map((p) => {
        const selecionadas = faixas.filter((f) => faixasSel.has(`${p}|${f.id}`))
        const min = numeroOuNull(custom[p]?.min ?? '')
        const max = numeroOuNull(custom[p]?.max ?? '')
        return { p, selecionadas, min, max, ativo: selecionadas.length > 0 || min != null || max != null }
      }),
    [parceiros, faixas, faixasSel, custom],
  )

  /** Cada bloco conta as faixas já aplicando os filtros dos outros parceiros. */
  const blocos = useMemo(
    () =>
      filtrosPar.map((fp, k) => {
        const universo = base.filter((l) => filtrosPar.every((o, j) => j === k || passaPar(l, o, modo)))
        const comVoto = universo.filter((l) => l.pares[k]?.total).length
        const distribuicao = faixas.map((faixa) => {
          let quantidade = 0
          let geral = 0
          let parceiro = 0
          for (const l of universo) {
            const par = l.pares[k]
            if (!par || !parNaFaixa2026(par, faixa, modo)) continue
            quantidade++
            if (par.lider === 0) geral++
            else if (par.lider === 1) parceiro++
          }
          return { faixa, quantidade, geral, parceiro }
        })
        return { p: fp.p, comVoto, semVoto: universo.length - comVoto, distribuicao }
      }),
    [base, filtrosPar, faixas, modo],
  )

  const filtradas = useMemo(
    () => base.filter((l) => filtrosPar.every((fp) => passaPar(l, fp, modo))),
    [base, filtrosPar, modo],
  )
  const ordenadas = useMemo(() => ordenar(filtradas, ordem), [filtradas, ordem])
  const grupos = useMemo(() => agruparPorBairro(ordenadas, n), [ordenadas, n])
  const sortKeyBairroEfetivo: SortKeyBairro =
    sortKeyBairro.startsWith('c') && Number(sortKeyBairro.slice(1)) >= n ? 'nome' : sortKeyBairro
  const gruposOrdenados = useMemo(
    () =>
      ordenarGrupos(grupos, sortKeyBairroEfetivo, sortDirBairro).map((g) => ({
        ...g,
        secoes: ordenarSecoesNoGrupo(g.secoes, sortKeyBairroEfetivo, sortDirBairro),
      })),
    [grupos, sortKeyBairroEfetivo, sortDirBairro],
  )

  function aplicarSortBairro(key: SortKeyBairro) {
    if (key === sortKeyBairroEfetivo) {
      setSortDirBairro((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKeyBairro(key)
      setSortDirBairro(defaultDirBairro(key))
    }
    resetPagina()
  }

  const marcadasLinhas = useMemo(() => linhas.filter((l) => marcadas.has(l.key)), [linhas, marcadas])
  const marcadasVotos = useMemo(() => somarVotos(marcadasLinhas, n), [marcadasLinhas, n])
  const marcadasPares = paresDe(marcadasVotos)

  const autoAbrir = termo !== '' || somenteMarcadas
  const estaAberto = (key: string) => autoAbrir || abertos.has(key)

  const alternarGrupo = (key: string) =>
    setAbertos((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const alternarSecao = (key: string) =>
    setMarcadas((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const alternarBairro = (g: GrupoBairro) =>
    setMarcadas((prev) => {
      const next = new Set(prev)
      const todas = g.secoes.every((s) => next.has(s.key))
      for (const s of g.secoes) {
        if (todas) next.delete(s.key)
        else next.add(s.key)
      }
      return next
    })

  const limparMarcadas = () => {
    setMarcadas(new Set())
    setSomenteMarcadas(false)
  }

  const resumo = useMemo(() => {
    const votos = somarVotos(filtradas, n)
    const porPar = parceiros.map((p) => {
      let geralFrente = 0
      let parceiroFrente = 0
      let empates = 0
      const difs: number[] = []
      const razoes: number[] = []
      let acima50 = 0
      for (const l of filtradas) {
        const par = l.pares[p - 1]
        if (!par?.total) continue
        if (par.lider === 0) geralFrente++
        else if (par.lider === 1) parceiroFrente++
        else empates++
        difs.push(par.diferenca)
        if (par.diferenca > 50) acima50++
        if (par.razaoPct != null) razoes.push(par.razaoPct)
      }
      difs.sort((a, b) => a - b)
      razoes.sort((a, b) => a - b)
      const comVoto = geralFrente + parceiroFrente + empates
      return {
        p,
        geralFrente,
        parceiroFrente,
        empates,
        comVoto,
        acima50,
        difMediana: difs.length ? difs[Math.floor(difs.length / 2)] : 0,
        razaoTotal: razaoPct2026(votos[0], votos[p]),
        razaoMediana: razoes.length ? razoes[Math.floor(razoes.length / 2)] : null,
      }
    })
    return { votos, porPar }
  }, [filtradas, n, parceiros])

  const totalVotos = useMemo(
    () => resumo.votos.reduce((a, b) => a + b, 0),
    [resumo.votos],
  )

  const parPrincipal = resumo.porPar[0]
  const saldoPrincipal = (resumo.votos[0] ?? 0) - (resumo.votos[1] ?? 0)
  const liderVotos = saldoPrincipal >= 0 ? 0 : 1

  const bairrosMaisFortes = useMemo(() => {
    const gruposFiltro = agruparPorBairro(filtradas, n)
    if (gruposFiltro.length === 0) return { ref: null, parceiro: null }
    let ref = gruposFiltro[0]
    let parceiro = gruposFiltro[0]
    for (const g of gruposFiltro) {
      if ((g.votos[0] ?? 0) > (ref.votos[0] ?? 0)) ref = g
      if ((g.votos[1] ?? 0) > (parceiro.votos[1] ?? 0)) parceiro = g
    }
    return { ref, parceiro }
  }, [filtradas, n])

  const insights = useMemo(() => {
    if (!parPrincipal) return [] as { icon: typeof Zap; texto: string }[]
    const itens: { icon: typeof Zap; texto: string }[] = []
    if (parPrincipal.comVoto > 0) {
      itens.push({
        icon: Zap,
        texto: `${formatarPct2026((parPrincipal.acima50 / parPrincipal.comVoto) * 100, 1)} das seções têm diferença acima de 50 votos.`,
      })
    }
    itens.push({
      icon: BarChart3,
      texto: `Diferença mediana de ${formatarVotos2026(parPrincipal.difMediana)} votos entre ${nomeGeral} e ${primeiroNome(1)}.`,
    })
    itens.push({
      icon: Trophy,
      texto:
        parPrincipal.geralFrente >= parPrincipal.parceiroFrente
          ? `${nomeGeral} lidera em ${formatarVotos2026(parPrincipal.geralFrente)} seções (${formatarPct2026(parPrincipal.comVoto ? (parPrincipal.geralFrente / parPrincipal.comVoto) * 100 : 0, 0)}).`
          : `${primeiroNome(1)} lidera em ${formatarVotos2026(parPrincipal.parceiroFrente)} seções.`,
    })
    if (bairrosMaisFortes.ref) {
      itens.push({
        icon: MapPin,
        texto: `Bairro mais forte de ${nomeGeral}: ${rotuloBairroForte(bairrosMaisFortes.ref)} · ${formatarVotos2026(bairrosMaisFortes.ref.votos[0] ?? 0)} votos.`,
      })
    }
    if (bairrosMaisFortes.parceiro) {
      itens.push({
        icon: MapPin,
        texto: `Bairro mais forte de ${primeiroNome(1)}: ${rotuloBairroForte(bairrosMaisFortes.parceiro)} · ${formatarVotos2026(bairrosMaisFortes.parceiro.votos[1] ?? 0)} votos.`,
      })
    }
    return itens
  }, [parPrincipal, nomeGeral, candidatos, bairrosMaisFortes])

  const resetPagina = () => setLimite(PAGE_SIZE)

  const alternarFaixa = (p: number, id: string) => {
    setCustom((prev) => ({ ...prev, [p]: { min: '', max: '' } }))
    setFaixasSel((prev) => {
      const next = new Set(prev)
      const chave = `${p}|${id}`
      if (next.has(chave)) next.delete(chave)
      else next.add(chave)
      return next
    })
    resetPagina()
  }

  const mudarCustom = (p: number, campo: keyof FaixaCustom, valor: string) => {
    setCustom((prev) => ({ ...prev, [p]: { min: prev[p]?.min ?? '', max: prev[p]?.max ?? '', [campo]: valor } }))
    setFaixasSel((prev) => new Set([...prev].filter((k) => !k.startsWith(`${p}|`))))
    resetPagina()
  }

  const trocarModo = (m: ModoFaixa2026) => {
    setModo(m)
    setFaixasSel(new Set())
    setCustom({})
    resetPagina()
  }

  const limparFiltros = () => {
    setFaixasSel(new Set())
    setCustom({})
    setFiltroLider('todos')
    setBusca('')
    resetPagina()
  }

  const exportar = () => {
    const escopo = normalizarTexto(escopoLabel).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    baixarCsv(
      `comparativo-por-secao-${candidatos.map((c) => c.id).join('-x-')}-${escopo}.csv`,
      secoesComparadasParaCsv2026(ordenadas, candidatos),
    )
  }

  const temFiltro = filtrosPar.some((f) => f.ativo) || filtroLider !== 'todos' || termo !== ''

  const textoDiff = (par: ParSecao2026, p: number) => {
    if (!par.total) return <span className="font-normal text-ck-muted">—</span>
    if (par.lider == null) {
      return (
        <span className="inline-flex rounded-full bg-[#eceef0] px-2 py-0.5 text-[11px] font-semibold text-ck-muted">
          empate
        </span>
      )
    }
    const refNaFrente = par.lider === 0
    return (
      <span
        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
          refNaFrente ? 'bg-yellow text-graphite' : 'bg-graphite/8 text-graphite'
        }`}
        title={refNaFrente ? nomeGeral : primeiroNome(p)}
      >
        {par.saldo > 0 ? '+' : '−'}
        {formatarVotos2026(par.diferenca)}
      </span>
    )
  }

  const celulasPares = (pares: ParSecao2026[], chave: string) =>
    pares.map((par, k) => {
      const p = k + 1
      const celulas = [
        <td
          key={`${chave}-v${p}`}
          className={`border-l border-graphite/8 px-3 py-1.5 text-right tabular-nums ${
            par.parceiro ? 'font-semibold' : 'text-ck-muted'
          }`}
        >
          {formatarVotos2026(par.parceiro)}
        </td>,
      ]
      if (mostrarDiff) {
        celulas.push(
          <td
            key={`${chave}-d${p}`}
            className="whitespace-nowrap px-3 py-1.5 text-right font-bold tabular-nums"
          >
            {textoDiff(par, p)}
          </td>,
        )
      }
      return celulas
    })

  const colsMetricas = mostrarDiff ? n + parceiros.length : n
  const gradeMobile = {
    gridTemplateColumns: `1.25rem minmax(0,1fr) repeat(${colsMetricas}, minmax(2.75rem,3.25rem))`,
  } as const

  const celulasMetricasMobile = (votos: number[], pares: ParSecao2026[]) => (
    <>
      <span className="text-right text-[13px] font-bold leading-tight tabular-nums text-graphite">
        {formatarVotos2026(votos[0] ?? 0)}
      </span>
      {parceiros.map((p) => {
        const par = pares[p - 1]
        return (
          <Fragment key={p}>
            <span className="text-right text-[13px] font-semibold leading-tight tabular-nums text-graphite">
              {formatarVotos2026(votos[p] ?? 0)}
            </span>
            {mostrarDiff ? (
              <span className="text-right text-[13px] font-bold leading-tight tabular-nums">
                {par ? textoDiff(par, p) : '—'}
              </span>
            ) : null}
          </Fragment>
        )
      })}
    </>
  )

  const donutBloco = blocos[0]
  const donutAtivos = (() => {
    if (!donutBloco) return new Set<string>()
    const ids = new Set<string>()
    for (const key of faixasSel) {
      if (key.startsWith(`${donutBloco.p}|`)) ids.add(key.slice(String(donutBloco.p).length + 1))
    }
    return ids
  })()

  return (
    <div className="space-y-5">
      {/* Hero: barras de candidatos + cards de destaque */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-graphite/8 bg-white p-4 shadow-ck sm:p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ck-muted">
            No filtro
          </p>
          <ul className="mt-4 space-y-4">
            {candidatos.map((c, i) => {
              const votos = resumo.votos[i] ?? 0
              const pct = totalVotos > 0 ? (votos / totalVotos) * 100 : 0
              return (
                <li key={c.id} className="flex items-center gap-3">
                  <CandidatoAvatar nome={c.nome} sq={c.sq} corPosicao={i} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-[14px] font-semibold leading-tight text-graphite">
                        {nomeProprio(c.nome)}
                      </p>
                      {i === 0 ? (
                        <span
                          className="rounded-full px-1.5 py-px text-[9px] font-bold tracking-wide"
                          style={{
                            backgroundColor: corCandidato(0),
                            color: corTextoSobreCandidato(0),
                          }}
                        >
                          REF
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#eceef0]">
                      <div
                        className="h-full rounded-full transition-[width] duration-500"
                        style={{
                          width: `${Math.max(pct, votos > 0 ? 1.5 : 0)}%`,
                          backgroundColor: corCandidato(i),
                        }}
                      />
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[14px] font-semibold leading-tight tabular-nums text-graphite">
                      {formatarVotos2026(votos)}
                      <span className="ml-1 text-[12px] font-medium text-ck-muted">votos</span>
                    </p>
                    <p className="text-[12px] font-semibold leading-tight tabular-nums text-ck-muted">
                      {formatarPct2026(pct, 1)}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-[1fr_auto]">
          <section className="rounded-2xl bg-graphite p-4 text-white shadow-ck sm:col-span-2 lg:col-span-1 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-yellow text-graphite">
                <Trophy className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-white/55">Vantagem no filtro</p>
                <p className="mt-1 text-[18px] font-bold leading-snug tracking-tight sm:text-[20px]">
                  {primeiroNome(liderVotos)} à frente{' '}
                  <span className="text-yellow">
                    +{formatarVotos2026(Math.abs(saldoPrincipal))} votos
                  </span>
                </p>
              </div>
            </div>
          </section>
          <section className="rounded-2xl border border-graphite/8 bg-white p-4 shadow-ck">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-yellow-soft text-graphite">
                <Layers className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-ck-muted">Seções analisadas</p>
                <p className="text-[18px] font-bold tabular-nums text-graphite">
                  {formatarVotos2026(filtradas.length)}
                </p>
              </div>
            </div>
          </section>
          <section className="rounded-2xl border border-graphite/8 bg-white p-4 shadow-ck">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-yellow-soft text-graphite">
                <Scale className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-ck-muted">Empates</p>
                <p className="text-[18px] font-bold tabular-nums text-graphite">
                  {formatarVotos2026(parPrincipal?.empates ?? 0)}
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Donut + insights */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <section className="rounded-2xl border border-graphite/8 bg-white p-4 shadow-ck sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-bold tracking-tight text-graphite">
                Distribuição da diferença
              </h3>
              <p className="text-[12px] text-ck-muted">
                Clique na legenda para filtrar seções
                {parceiros.length > 1 ? ` · vs ${primeiroNome(1)}` : ''}
              </p>
            </div>
            <div className="inline-flex overflow-hidden rounded-full border border-graphite/10 bg-[#f3f4f5] p-0.5 text-[11px] font-semibold">
              {(
                [
                  ['votos', 'Em votos'],
                  ['pct', '% da soma'],
                  ['razao', `% de ${nomeGeral}`],
                ] as const
              ).map(([m, rotulo]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => trocarModo(m)}
                  className={`rounded-full px-2.5 py-1 transition ${
                    modo === m
                      ? 'bg-graphite text-white'
                      : 'text-ck-muted hover:text-graphite'
                  }`}
                >
                  {rotulo}
                </button>
              ))}
            </div>
          </div>

          {donutBloco ? (
            <div className="mt-4">
              <ComparativoDonut
                centro={formatarVotos2026(donutBloco.comVoto)}
                subcentro="seções"
                fatias={donutBloco.distribuicao.map((d, i) => ({
                  id: d.faixa.id,
                  rotulo: d.faixa.rotulo,
                  valor: d.quantidade,
                  cor: CORES_FAIXA_DONUT[i % CORES_FAIXA_DONUT.length],
                }))}
                ativoIds={donutAtivos}
                onToggle={(id) => alternarFaixa(donutBloco.p, id)}
              />
              {parceiros.length > 1
                ? blocos.slice(1).map(({ p, distribuicao }) => (
                    <div key={p} className="mt-4 border-t border-graphite/8 pt-3">
                      <p className="mb-2 text-[12px] font-semibold text-graphite">
                        vs {nomeProprio(candidatos[p].nome)}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {distribuicao.map(({ faixa, quantidade }, i) => {
                          const ativo = faixasSel.has(`${p}|${faixa.id}`)
                          return (
                            <button
                              key={faixa.id}
                              type="button"
                              onClick={() => alternarFaixa(p, faixa.id)}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold tabular-nums transition ${
                                ativo
                                  ? 'border-yellow bg-yellow-soft'
                                  : 'border-graphite/10 bg-[#f7f8f9] hover:border-graphite/25'
                              }`}
                            >
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{
                                  backgroundColor: CORES_FAIXA_DONUT[i % CORES_FAIXA_DONUT.length],
                                }}
                              />
                              {faixa.rotulo}
                              <span className="text-ck-muted">{quantidade}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))
                : null}
              <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-graphite/8 pt-3 text-[12px]">
                <span className="text-ck-muted">Faixa custom.</span>
                <input
                  inputMode="decimal"
                  value={custom[1]?.min ?? ''}
                  onChange={(e) => mudarCustom(1, 'min', e.target.value)}
                  placeholder="mín."
                  className="h-8 w-16 rounded-lg border border-graphite/12 bg-[#f7f8f9] px-2 text-right tabular-nums outline-none focus:border-yellow focus:bg-white"
                />
                <span className="text-ck-muted">até</span>
                <input
                  inputMode="decimal"
                  value={custom[1]?.max ?? ''}
                  onChange={(e) => mudarCustom(1, 'max', e.target.value)}
                  placeholder="máx."
                  className="h-8 w-16 rounded-lg border border-graphite/12 bg-[#f7f8f9] px-2 text-right tabular-nums outline-none focus:border-yellow focus:bg-white"
                />
                <span className="text-ck-muted">{unidade}</span>
              </div>
            </div>
          ) : null}
        </section>

        <section className="rounded-2xl border border-graphite/8 bg-white p-4 shadow-ck sm:p-5">
          <h3 className="text-[15px] font-bold tracking-tight text-graphite">
            Principais insights
          </h3>
          <ul className="mt-4 space-y-3">
            {insights.map((item) => {
              const Icon = item.icon
              return (
                <li
                  key={item.texto}
                  className="flex gap-3 rounded-xl bg-[#f7f8f9] px-3 py-3 text-[13px] leading-snug text-graphite"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-yellow text-graphite">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="pt-1 font-medium">{item.texto}</span>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      {/* Controles da lista */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filtroLider}
            onChange={(e) => {
              setFiltroLider(e.target.value as FiltroLider)
              resetPagina()
            }}
            className="h-9 rounded-xl border border-graphite/12 bg-white px-3 text-[13px] outline-none focus:border-yellow"
          >
            <option value="todos">Quem está à frente: todos</option>
            <option value="geral">
              {nomeGeral} à frente {parceiros.length > 1 ? 'de todos os parceiros' : `de ${primeiroNome(1)}`}
            </option>
            {parceiros.map((p) => (
              <optgroup key={p} label={nomeProprio(candidatos[p].nome)}>
                <option value={`p${p}`}>
                  {primeiroNome(p)} à frente de {nomeGeral}
                </option>
                <option value={`e${p}`}>
                  Empate {nomeGeral} × {primeiroNome(p)}
                </option>
              </optgroup>
            ))}
          </select>
          <select
            value={ordem}
            onChange={(e) => setOrdem(e.target.value as OrdemSecoes)}
            className="h-9 rounded-xl border border-graphite/12 bg-white px-3 text-[13px] outline-none focus:border-yellow"
          >
            {parceiros.map((p) => (
              <optgroup key={p} label={`${nomeGeral} × ${nomeProprio(candidatos[p].nome)}`}>
                <option value={`dif-asc-${p}`}>Menor diferença ({primeiroNome(p)})</option>
                <option value={`dif-desc-${p}`}>Maior diferença ({primeiroNome(p)})</option>
                <option value={`margem-asc-${p}`}>Menor margem % ({primeiroNome(p)})</option>
                <option value={`margem-desc-${p}`}>Maior margem % ({primeiroNome(p)})</option>
                <option value={`razao-asc-${p}`}>
                  Menor % de {nomeGeral} ({primeiroNome(p)})
                </option>
                <option value={`razao-desc-${p}`}>
                  Maior % de {nomeGeral} ({primeiroNome(p)})
                </option>
              </optgroup>
            ))}
            <optgroup label="Geral">
              <option value="total">Soma dos votos</option>
              {candidatos.map((c, i) => (
                <option key={c.id} value={`c${i}`}>
                  Votos de {nomeProprio(c.nome)}
                </option>
              ))}
              <option value="bairro">Bairro e seção</option>
            </optgroup>
          </select>
          {temFiltro && (
            <button
              type="button"
              onClick={limparFiltros}
              className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[13px] font-semibold text-graphite hover:underline"
            >
              <X className="h-4 w-4" />
              Limpar filtros
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <input
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value)
                resetPagina()
              }}
              placeholder={comMunicipio ? 'Buscar município, bairro ou seção' : 'Buscar bairro ou seção'}
              className="h-9 w-full max-w-[260px] rounded-xl border border-graphite/12 bg-white pl-3 pr-10 text-[13px] outline-none focus:border-yellow"
            />
            <span className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-lg bg-yellow">
              <Search className="h-4 w-4" />
            </span>
          </div>
          <button
            type="button"
            onClick={exportar}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-graphite px-4 text-[12px] font-semibold text-white shadow-[0_6px_16px_rgba(36,38,41,0.14)] transition hover:bg-graphite-lift"
          >
            <Download className="h-3.5 w-3.5 text-yellow" />
            Exportar CSV
          </button>
        </div>
      </div>

      {marcadas.size > 0 && (
        <section className="rounded-2xl border border-yellow/60 bg-yellow-soft p-4 shadow-ck">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-[15px] font-bold">
              <CheckSquare className="h-5 w-5 text-graphite" />
              {formatarVotos2026(marcadas.size)} {marcadas.size === 1 ? 'seção marcada' : 'seções marcadas'}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={somenteMarcadas}
                onClick={() => {
                  setSomenteMarcadas((v) => !v)
                  resetPagina()
                }}
                className={`h-8 rounded-md px-3 text-[13px] font-semibold ${
                  somenteMarcadas ? 'bg-yellow' : 'bg-white hover:bg-[#f5f5f5]'
                }`}
              >
                {somenteMarcadas ? 'Mostrando só as marcadas' : 'Ver só as marcadas'}
              </button>
              <button
                type="button"
                onClick={limparMarcadas}
                className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[13px] font-semibold text-graphite hover:underline"
              >
                <X className="h-4 w-4" />
                Limpar seleção
              </button>
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-4 text-[13px] md:grid-cols-[repeat(auto-fit,minmax(140px,1fr))]">
            {candidatos.map((c, i) => (
              <div key={c.id}>
                <dt className="flex items-center gap-1.5 text-ck-muted">
                  <CandidatoAvatar nome={c.nome} sq={c.sq} corPosicao={i} size="xs" />
                  {nomeProprio(c.nome)}
                </dt>
                <dd className="text-lg font-bold">
                  {formatarVotos2026(marcadasVotos[i])}
                  <span className="ml-1 text-[12px] font-normal text-ck-muted">votos</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[13px]">
            {marcadasPares.map((par, k) => {
              const p = k + 1
              return (
                <div key={p} className="tabular-nums">
                  <span className="font-semibold">
                    {nomeGeral} × {primeiroNome(p)}:
                  </span>{' '}
                  {!par.total ? (
                    <span className="text-ck-muted">sem votos</span>
                  ) : par.lider == null ? (
                    <span className="text-ck-muted">empate</span>
                  ) : (
                    <span className="font-semibold" style={{ color: corCandidatoTexto(par.lider === 0 ? 0 : p) }}>
                      {primeiroNome(par.lider === 0 ? 0 : p)} +{formatarVotos2026(par.diferenca)}
                    </span>
                  )}
                  <span className="text-ck-muted">
                    {' '}
                    · {primeiroNome(p)} = {formatarRazao(par.razaoPct)} de {nomeGeral}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Mobile: CTA explorar (mockup) */}
      {!explorarMobile ? (
        <button
          type="button"
          onClick={() => setExplorarMobile(true)}
          className="flex w-full items-center justify-between rounded-2xl bg-yellow px-5 py-4 text-left shadow-[0_10px_28px_rgba(242,185,0,0.35)] md:hidden"
        >
          <div>
            <p className="text-[15px] font-bold text-graphite">Explorar bairros</p>
            <p className="text-[12px] font-medium text-graphite/70">
              {formatarVotos2026(grupos.length)} bairros · {formatarVotos2026(ordenadas.length)}{' '}
              seções
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-graphite" />
        </button>
      ) : null}

      <section
        className={`space-y-4 ${explorarMobile ? 'block' : 'hidden md:block'}`}
      >
      <div className="flex flex-col gap-3 rounded-2xl border border-graphite/8 bg-white p-4 shadow-ck sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-5">
        <div>
          <h3 className="text-[15px] font-bold tracking-tight text-graphite">
            Explorar por bairro
          </h3>
          <p className="text-[12px] text-ck-muted">
            {formatarVotos2026(grupos.length)} bairros · {formatarVotos2026(ordenadas.length)}{' '}
            seções · {escopoLabel}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sortKeyBairroEfetivo}
            onChange={(e) => {
              const key = e.target.value as SortKeyBairro
              setSortKeyBairro(key)
              setSortDirBairro(defaultDirBairro(key))
              resetPagina()
            }}
            className="h-9 min-w-0 rounded-xl border border-graphite/12 bg-white px-2.5 text-[12px] font-medium normal-case outline-none focus:border-yellow"
            aria-label="Ordenar bairros por"
          >
            <option value="nome">Bairro</option>
            {mostrarDiff ? <option value="dif">Diferença</option> : null}
            <option value="total">Soma dos votos</option>
            {candidatos.map((c, i) => (
              <option key={c.id} value={`c${i}`}>
                Votos · {primeiroNome(i)}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setSortDirBairro((d) => (d === 'asc' ? 'desc' : 'asc'))
              resetPagina()
            }}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-graphite/12 bg-white px-2.5 text-[12px] font-semibold text-graphite"
            aria-label="Inverter ordem dos bairros"
          >
            {sortDirBairro === 'asc' ? (
              <ArrowUp className="h-3.5 w-3.5 text-yellow" />
            ) : (
              <ArrowDown className="h-3.5 w-3.5 text-yellow" />
            )}
            {sortKeyBairroEfetivo === 'nome'
              ? sortDirBairro === 'asc'
                ? 'A–Z'
                : 'Z–A'
              : sortDirBairro === 'desc'
                ? 'Maior'
                : 'Menor'}
          </button>
          <button
            type="button"
            onClick={() => setAbertos(new Set(grupos.map((g) => g.key)))}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-graphite/12 bg-[#f7f8f9] px-3 text-[12px] font-bold uppercase tracking-wide text-graphite transition hover:border-graphite/30"
          >
            <ChevronsUpDown className="h-3.5 w-3.5 text-yellow" />
            Expandir
          </button>
          <button
            type="button"
            onClick={() => setAbertos(new Set())}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-graphite/12 bg-[#f7f8f9] px-3 text-[12px] font-bold uppercase tracking-wide text-graphite transition hover:border-graphite/30"
          >
            <ChevronsDownUp className="h-3.5 w-3.5 text-yellow" />
            Recolher
          </button>
          {explorarMobile ? (
            <button
              type="button"
              onClick={() => setExplorarMobile(false)}
              className="inline-flex h-9 items-center gap-1 rounded-full px-2 text-[12px] font-bold uppercase tracking-wide text-ck-muted md:hidden"
            >
              <X className="h-3.5 w-3.5" />
              Fechar
            </button>
          ) : null}
        </div>
      </div>

      {/* Mobile: grade alinhada (bairro + votos) */}
      <div className="overflow-hidden rounded-2xl border border-graphite/8 bg-white shadow-ck md:hidden">
        <div
          className="grid items-center gap-x-1.5 border-b border-graphite/8 bg-[#f7f8f9] px-2.5 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-ck-muted"
          style={gradeMobile}
        >
          <span aria-hidden className="block" />
          <span className="truncate">Bairro</span>
          <span className="truncate text-right" title={nomeProprio(candidatos[0].nome)}>
            {primeiroNome(0)}
          </span>
          {parceiros.map((p) => (
            <Fragment key={p}>
              <span className="truncate text-right" title={nomeProprio(candidatos[p].nome)}>
                {primeiroNome(p)}
              </span>
              {mostrarDiff ? <span className="text-right">Dif.</span> : null}
            </Fragment>
          ))}
        </div>
        {gruposOrdenados.slice(0, limite).map((g) => {
          const aberto = estaAberto(g.key)
          return (
            <div key={g.key} className="border-b border-graphite/[0.06] last:border-0">
              <button
                type="button"
                aria-expanded={aberto}
                onClick={() => alternarGrupo(g.key)}
                className="grid w-full items-center gap-x-1.5 px-2.5 py-1.5 text-left"
                style={gradeMobile}
              >
                <ChevronRight
                  className={`h-3.5 w-3.5 justify-self-center text-yellow transition-transform ${aberto ? 'rotate-90' : ''}`}
                />
                <span className="truncate text-[13px] font-semibold leading-tight uppercase text-graphite">
                  {comMunicipio ? `${g.municipioNome} › ` : ''}
                  {g.bairro}
                </span>
                {celulasMetricasMobile(g.votos, g.pares)}
              </button>
              {aberto ? (
                <ul className="bg-[#fafafa]">
                  {g.secoes.map((l) => (
                    <li
                      key={l.key}
                      className="grid items-center gap-x-1.5 border-t border-graphite/[0.05] px-2.5 py-1"
                      style={gradeMobile}
                    >
                      <span aria-hidden className="block" />
                      <span
                        className="min-w-0 truncate text-[11px] text-ck-muted"
                        title={l.localNome}
                      >
                        <span className="font-semibold tabular-nums text-graphite">
                          Seção {formatarSecao2026(l.secao)}
                        </span>
                        {l.localNome ? (
                          <span className="font-normal"> · {l.localNome}</span>
                        ) : null}
                      </span>
                      {celulasMetricasMobile(l.votos, l.pares)}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          )
        })}
        {ordenadas.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-ck-muted">
            Nenhuma seção nessa combinação de filtros.
          </p>
        ) : null}
      </div>

      {/* Desktop: tabela */}
      <div className="hidden overflow-hidden rounded-2xl border border-graphite/8 bg-white shadow-ck md:block">
        <div className="overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead className="bg-[#f7f8f9] text-left text-[11px] font-semibold uppercase tracking-wide text-ck-muted">
            <tr>
              <th className="w-8 px-3 py-3">
                <span className="sr-only">Marcar</span>
              </th>
              <th className="px-3 py-3">#</th>
              <SortThBairro
                label={comMunicipio ? 'Município › Bairro' : 'Bairro'}
                active={sortKeyBairroEfetivo === 'nome'}
                dir={sortDirBairro}
                onClick={() => aplicarSortBairro('nome')}
              />
              <SortThBairro
                label={
                  <span className="inline-flex items-center gap-1.5 normal-case">
                    <CandidatoAvatar
                      nome={candidatos[0].nome}
                      sq={candidatos[0].sq}
                      corPosicao={0}
                      size="xs"
                    />
                    {nomeProprio(candidatos[0].nome)}
                  </span>
                }
                active={sortKeyBairroEfetivo === 'c0'}
                dir={sortDirBairro}
                align="right"
                onClick={() => aplicarSortBairro('c0')}
              />
              {parceiros.map((p) => (
                <Fragment key={p}>
                  <SortThBairro
                    label={
                      <span className="inline-flex items-center gap-1.5 normal-case">
                        <CandidatoAvatar
                          nome={candidatos[p].nome}
                          sq={candidatos[p].sq}
                          corPosicao={p}
                          size="xs"
                        />
                        {nomeProprio(candidatos[p].nome)}
                      </span>
                    }
                    active={sortKeyBairroEfetivo === `c${p}`}
                    dir={sortDirBairro}
                    align="right"
                    onClick={() => aplicarSortBairro(`c${p}`)}
                  />
                  {mostrarDiff ? (
                    <SortThBairro
                      label="Diferença"
                      active={sortKeyBairroEfetivo === 'dif'}
                      dir={sortDirBairro}
                      align="right"
                      onClick={() => aplicarSortBairro('dif')}
                    />
                  ) : null}
                </Fragment>
              ))}
            </tr>
          </thead>
          <tbody>
            {gruposOrdenados.slice(0, limite).map((g, idx) => {
              const aberto = estaAberto(g.key)
              const qtdMarcadas = g.secoes.filter((s) => marcadas.has(s.key)).length
              const todasMarcadas = qtdMarcadas === g.secoes.length
              return [
                <tr key={g.key} className="border-t border-graphite/8 bg-[#fafafa] font-semibold">
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={todasMarcadas}
                      ref={(el) => {
                        if (el) el.indeterminate = qtdMarcadas > 0 && !todasMarcadas
                      }}
                      onChange={() => alternarBairro(g)}
                      aria-label={`Marcar todas as seções de ${g.bairro}`}
                      className="h-4 w-4 cursor-pointer accent-yellow"
                    />
                  </td>
                  <td className="px-3 py-2.5 tabular-nums text-ck-muted">{idx + 1}</td>
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      aria-expanded={aberto}
                      onClick={() => alternarGrupo(g.key)}
                      className="flex items-center gap-1.5 text-left uppercase hover:text-graphite"
                    >
                      <ChevronRight
                        className={`h-4 w-4 shrink-0 text-yellow transition-transform ${aberto ? 'rotate-90' : ''}`}
                      />
                      {comMunicipio ? `${g.municipioNome} › ` : ''}
                      {g.bairro}
                      <span className="ml-1.5 font-normal normal-case text-ck-muted">
                        · {g.secoes.length} seções
                      </span>
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-right font-bold tabular-nums">
                    {formatarVotos2026(g.votos[0] ?? 0)}
                  </td>
                  {celulasPares(g.pares, `g${g.key}`)}
                </tr>,
                ...(aberto
                  ? g.secoes.map((l) => (
                      <tr
                        key={l.key}
                        className={`border-t border-graphite/6 ${marcadas.has(l.key) ? 'bg-yellow-soft' : 'hover:bg-[#fafafa]'}`}
                      >
                        <td className="px-3 py-2">
                          <input
                            type="checkbox"
                            checked={marcadas.has(l.key)}
                            onChange={() => alternarSecao(l.key)}
                            aria-label={`Marcar ${rotuloSecaoComLocal(l)}`}
                            className="h-4 w-4 cursor-pointer accent-yellow"
                          />
                        </td>
                        <td className="px-3 py-2" />
                        <td className="max-w-[320px] py-2 pl-10 pr-3 text-ck-muted" title={l.localNome}>
                          <span className="block truncate">
                            <span className="font-semibold tabular-nums text-graphite">
                              Seção {formatarSecao2026(l.secao)}
                            </span>
                            {l.localNome ? (
                              <span className="font-normal"> · {l.localNome}</span>
                            ) : null}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-bold tabular-nums">
                          {formatarVotos2026(l.votos[0] ?? 0)}
                        </td>
                        {celulasPares(l.pares, l.key)}
                      </tr>
                    ))
                  : []),
              ]
            })}
            {ordenadas.length === 0 && (
              <tr>
                <td
                  colSpan={3 + 1 + (mostrarDiff ? 2 : 1) * parceiros.length}
                  className="px-3 py-8 text-center text-ck-muted"
                >
                  Nenhuma seção nessa combinação de filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>

      {gruposOrdenados.length > limite && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setLimite((v) => v + PAGE_SIZE)}
            className="inline-flex h-11 items-center justify-center rounded-full bg-graphite px-6 text-[13px] font-semibold text-white shadow-[0_8px_24px_rgba(36,38,41,0.16)] transition hover:bg-graphite-lift"
          >
            Carregar mais ({formatarVotos2026(gruposOrdenados.length - limite)} bairros restantes)
          </button>
        </div>
      )}
      </section>
    </div>
  )
}
