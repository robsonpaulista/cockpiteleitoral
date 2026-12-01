'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  Bookmark,
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  Search,
  Share2,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react'
import type { ResultadoSecao2026Payload } from '@/lib/resultado-secao-2026'
import {
  formatarPct2026,
  formatarVotos2026,
  listarCandidatos2026,
  listarSecoesDoBairro2026,
  resumirBairros2026,
  resumirCandidato2026,
  resumirMunicipios2026,
  secoesDoCandidato2026,
} from '@/lib/resultado-secao-2026'
import { fetchResultadoSecao2026 } from '@/lib/services/resultado-secao-2026'
import { normalizeSearchText } from '@/lib/services/busca-global-service'
import {
  getSavedConsultations,
  recordRecentConsultation,
  subscribeUserActivity,
  toggleSavedConsultation,
} from '@/lib/services/user-activity-store'
import { nomeProprio } from '@/lib/comparativo-ui'
import {
  formatarNomeTerritorio,
  formatarSituacaoEleitoral,
} from '@/lib/resultados-format'
import { MapaEleitoralView } from '@/components/resultados/mapa-eleitoral-view'
import {
  INITIAL_MUNICIPIO_DETALHE_STATE,
  MunicipioDetalheView,
  type MunicipioDetalheState,
} from '@/components/resultados/municipio-detalhe-view'
import {
  INITIAL_TERRITORIO_LIST_STATE,
  TerritorioDetalheView,
  type TerritorioListState,
  type TerritorioNivel,
} from '@/components/resultados/territorio-detalhe-view'
import {
  RankingMunicipiosView,
  type RankingState,
} from '@/components/resultados/ranking-municipios-view'
import { Button, Card, ErrorState } from '@/components/ui'
import { CandidateOverviewCard } from '@/components/resultados/candidate-overview-card'
import { VoteDistributionCard } from '@/components/resultados/vote-distribution-card'
import { ExploreSection, type ExploreTab } from '@/components/resultados/explore-section'
import { ResultadosSkeleton } from '@/components/resultados/resultados-skeleton'
import { CandidatePickerSheet } from '@/components/resultados/candidate-picker-sheet'

function extrairAnoEleicao(eleicao: string | undefined): string {
  if (!eleicao) return '2026'
  const match = eleicao.match(/\b(20\d{2})\b/)
  return match ? match[1] : eleicao
}

const PAGE_SIZE = 40

type SortDir = 'asc' | 'desc'
type SortKeyMunicipio = 'nome' | 'votos' | 'pctTotal' | 'secoes' | 'secoesComVoto' | 'mediaSecao'
type SortKeyBairro = 'nome' | 'votos' | 'pctMunicipio' | 'secoes' | 'secoesComVoto' | 'mediaSecao'
type SortKeySecao = 'secao' | 'zona' | 'localNome' | 'votos' | 'pctBairro'

function defaultDir(key: string): SortDir {
  return key === 'nome' || key === 'localNome' ? 'asc' : 'desc'
}

function SortTh({
  label,
  active,
  dir,
  align = 'left',
  onClick,
}: {
  label: string
  active: boolean
  dir: SortDir
  align?: 'left' | 'right'
  onClick: () => void
}) {
  const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown
  return (
    <th className={`px-4 py-3 font-semibold ${align === 'right' ? 'text-right' : ''}`}>
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 uppercase tracking-wide transition hover:text-carbon ${
          align === 'right' ? 'flex-row-reverse' : ''
        } ${active ? 'text-carbon' : 'text-cx-slate'}`}
      >
        {label}
        <Icon className={`h-3.5 w-3.5 ${active ? 'text-gold-text' : 'opacity-50'}`} />
      </button>
    </th>
  )
}

export interface ResultadosPanelProps {
  userId?: string | null
  initialCargo?: string
  initialCandidato?: string
}

export function ResultadosPanel({
  userId,
  initialCargo,
  initialCandidato,
}: ResultadosPanelProps) {
  const [payload, setPayload] = useState<ResultadoSecao2026Payload | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [erro, setErro] = useState<string | null>(null)
  const [cargo, setCargo] = useState<string>('')
  const [candidatoId, setCandidatoId] = useState<string>('')
  const [pickerAberto, setPickerAberto] = useState<boolean>(false)
  const [filtrosAbertos, setFiltrosAbertos] = useState<boolean>(false)
  const [mapaAberto, setMapaAberto] = useState<boolean>(false)
  const [rankingAberto, setRankingAberto] = useState<boolean>(false)
  const [rankingState, setRankingState] = useState<RankingState>({
    query: '',
    filterMode: 'com-votos',
    sortOption: 'votos-desc',
    visibleCount: PAGE_SIZE,
  })
  const [municipioDetalheState, setMunicipioDetalheState] =
    useState<MunicipioDetalheState>(INITIAL_MUNICIPIO_DETALHE_STATE)
  const [territorioStack, setTerritorioStack] = useState<
    Array<{
      nivel: TerritorioNivel
      listState: TerritorioListState
      returnScrollY: number
    }>
  >([])
  const [exploreTab, setExploreTab] = useState<ExploreTab | null>(null)
  const [busca, setBusca] = useState<string>('')
  const [visiveis, setVisiveis] = useState<number>(PAGE_SIZE)
  const [municipioCodigo, setMunicipioCodigo] = useState<string | null>(null)
  const [bairroNome, setBairroNome] = useState<string | null>(null)
  const [sortKeyMunicipio, setSortKeyMunicipio] = useState<SortKeyMunicipio>('votos')
  const [sortDirMunicipio, setSortDirMunicipio] = useState<SortDir>('desc')
  const [sortKeyBairro, setSortKeyBairro] = useState<SortKeyBairro>('votos')
  const [sortDirBairro, setSortDirBairro] = useState<SortDir>('desc')
  const [sortKeySecao, setSortKeySecao] = useState<SortKeySecao>('votos')
  const [sortDirSecao, setSortDirSecao] = useState<SortDir>('desc')
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set<string>())
  const [shareFeedback, setShareFeedback] = useState<boolean>(false)

  const hydratedRef = useRef<boolean>(false)
  const exploreDetailRef = useRef<HTMLDivElement>(null)
  const rankingScrollRef = useRef<number>(0)
  const origemMunicipioRef = useRef<'ranking' | 'mapa' | 'resultados'>('resultados')

  const carregarDados = useCallback(() => {
    setLoading(true)
    setErro(null)
    return fetchResultadoSecao2026()
      .then((data) => {
        setPayload(data)
      })
      .catch((e: unknown) => {
        setErro(e instanceof Error ? e.message : 'Falha ao carregar resultados eleitorais.')
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    void carregarDados()
  }, [carregarDados])

  useEffect(() => {
    const syncSaved = () => {
      const list = getSavedConsultations(userId)
      setSavedIds(new Set(list.map((item) => item.id)))
    }
    syncSaved()
    return subscribeUserActivity(syncSaved)
  }, [userId])

  const candidatosTodos = useMemo(
    () => (payload ? listarCandidatos2026(payload) : []),
    [payload],
  )

  const cargos = useMemo(() => {
    const set = new Set(candidatosTodos.map((c) => c.cargo).filter(Boolean))
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [candidatosTodos])

  // Hidratação única via parâmetros de URL (Busca Global / Recentes / Salvos)
  useEffect(() => {
    if (hydratedRef.current || candidatosTodos.length === 0) return
    hydratedRef.current = true

    if (initialCargo) {
      const targetCargo = normalizeSearchText(initialCargo)
      const matchedCargo = cargos.find((c) => normalizeSearchText(c) === targetCargo)
      if (matchedCargo) setCargo(matchedCargo)
    }

    if (initialCandidato) {
      const targetCand = normalizeSearchText(initialCandidato)
      const matchedCand = candidatosTodos.find(
        (c) =>
          normalizeSearchText(c.nome) === targetCand ||
          c.id === initialCandidato ||
          c.numero === initialCandidato,
      )
      if (matchedCand) {
        setCargo(matchedCand.cargo)
        setCandidatoId(matchedCand.id)
      }
    }
  }, [candidatosTodos, cargos, initialCandidato, initialCargo])

  const candidatosPorCargo = useMemo(() => {
    if (!cargo) return candidatosTodos
    return candidatosTodos.filter((c) => c.cargo === cargo)
  }, [candidatosTodos, cargo])

  const candidato = candidatosTodos.find((c) => c.id === candidatoId) ?? null
  const situacaoFormatada = candidato
    ? formatarSituacaoEleitoral(candidato.situacao, candidato.nome)
    : null

  const secoes = useMemo(
    () => (payload && candidato ? secoesDoCandidato2026(payload, candidato) : []),
    [payload, candidato],
  )
  const resumo = useMemo(
    () => (payload && candidato ? resumirCandidato2026(payload, secoes) : null),
    [payload, candidato, secoes],
  )
  const municipios = useMemo(
    () => (payload && candidato ? resumirMunicipios2026(payload, secoes) : []),
    [payload, candidato, secoes],
  )

  const municipiosComVoto = useMemo(
    () => municipios.filter((m) => m.votos > 0).length,
    [municipios],
  )

  const municipioSel = useMemo(
    () => (municipioCodigo ? municipios.find((m) => m.codigo === municipioCodigo) ?? null : null),
    [municipios, municipioCodigo],
  )

  const bairros = useMemo(
    () =>
      payload && candidato && municipioCodigo
        ? resumirBairros2026(payload, secoes, municipioCodigo)
        : [],
    [candidato, municipioCodigo, payload, secoes],
  )

  const bairroSel = useMemo(
    () => (bairroNome ? bairros.find((b) => b.nome === bairroNome) ?? null : null),
    [bairros, bairroNome],
  )

  const secoesBairro = useMemo(
    () =>
      payload && municipioCodigo && bairroNome
        ? listarSecoesDoBairro2026(payload, secoes, municipioCodigo, bairroNome)
        : [],
    [bairroNome, municipioCodigo, payload, secoes],
  )

  // Registra consulta real em Consultas Recentes quando o candidato é selecionado
  useEffect(() => {
    if (!candidato || !userId) return
    recordRecentConsultation(userId, {
      id: `cand:${candidato.cargo}:${candidato.numero}`,
      module: 'resultados',
      title: nomeProprio(candidato.nome),
      context: [candidato.partido, nomeProprio(candidato.cargo)].filter(Boolean).join(' · '),
      href: `/app/resultados?candidato=${encodeURIComponent(candidato.nome)}&cargo=${encodeURIComponent(candidato.cargo)}`,
      sq: candidato.sq,
    })
  }, [candidato, userId])

  const q = normalizeSearchText(busca)

  const municipiosFiltrados = useMemo(() => {
    const base = !q
      ? [...municipios]
      : municipios.filter(
          (m) => normalizeSearchText(m.nome).includes(q) || m.codigo.includes(q),
        )
    const dir = sortDirMunicipio === 'asc' ? 1 : -1
    base.sort((a, b) => {
      if (sortKeyMunicipio === 'nome') {
        return dir * a.nome.localeCompare(b.nome, 'pt-BR') || b.votos - a.votos
      }
      const av = a[sortKeyMunicipio]
      const bv = b[sortKeyMunicipio]
      return dir * (av - bv) || a.nome.localeCompare(b.nome, 'pt-BR')
    })
    return base
  }, [municipios, q, sortDirMunicipio, sortKeyMunicipio])

  const bairrosFiltrados = useMemo(() => {
    const base = !q
      ? [...bairros]
      : bairros.filter((b) => normalizeSearchText(b.nome).includes(q))
    const dir = sortDirBairro === 'asc' ? 1 : -1
    base.sort((a, b) => {
      if (sortKeyBairro === 'nome') {
        return dir * a.nome.localeCompare(b.nome, 'pt-BR') || b.votos - a.votos
      }
      const av = a[sortKeyBairro]
      const bv = b[sortKeyBairro]
      return dir * (av - bv) || a.nome.localeCompare(b.nome, 'pt-BR')
    })
    return base
  }, [bairros, q, sortDirBairro, sortKeyBairro])

  const secoesFiltradas = useMemo(() => {
    const base = !q
      ? [...secoesBairro]
      : secoesBairro.filter(
          (s) =>
            normalizeSearchText(s.localNome).includes(q) ||
            String(s.secao).includes(q) ||
            String(s.zona).includes(q),
        )
    const dir = sortDirSecao === 'asc' ? 1 : -1
    base.sort((a, b) => {
      if (sortKeySecao === 'localNome') {
        return dir * a.localNome.localeCompare(b.localNome, 'pt-BR') || b.votos - a.votos
      }
      const av = a[sortKeySecao]
      const bv = b[sortKeySecao]
      return dir * (av - bv) || a.secao - b.secao
    })
    return base
  }, [q, secoesBairro, sortDirSecao, sortKeySecao])

  const nivel: 'municipio' | 'bairro' | 'secao' = bairroSel
    ? 'secao'
    : municipioSel
      ? 'bairro'
      : 'municipio'

  const listaMunicipios = municipiosFiltrados.slice(0, visiveis)
  const listaBairros = bairrosFiltrados.slice(0, visiveis)
  const listaSecoes = secoesFiltradas.slice(0, visiveis)

  const totalLista =
    nivel === 'secao'
      ? secoesFiltradas.length
      : nivel === 'bairro'
        ? bairrosFiltrados.length
        : municipiosFiltrados.length

  const listaLen =
    nivel === 'secao'
      ? listaSecoes.length
      : nivel === 'bairro'
        ? listaBairros.length
        : listaMunicipios.length

  const temMais = listaLen < totalLista
  const maxVotos =
    nivel === 'secao'
      ? Math.max(1, ...secoesBairro.map((s) => s.votos), 0)
      : nivel === 'bairro'
        ? Math.max(1, ...bairros.map((b) => b.votos), 0)
        : Math.max(1, ...municipios.map((m) => m.votos), 0)

  const distribuicao = useMemo(() => {
    if (!resumo) return null
    const comVoto = municipios.filter((m) => m.votos > 0).sort((a, b) => b.votos - a.votos)
    const top = comVoto.slice(0, 3)
    const topVotos = top.reduce((acc, m) => acc + m.votos, 0)
    const outrosVotos = Math.max(0, resumo.votos - topVotos)
    const outrosQuantidade = Math.max(0, comVoto.length - top.length)
    return {
      topMunicipios: top.map((m) => ({
        codigo: m.codigo,
        nome: m.nome,
        votos: m.votos,
        pct: m.pctTotal,
      })),
      outrosVotos,
      outrosQuantidade,
    }
  }, [municipios, resumo])

  function resetLista() {
    setBusca('')
    setVisiveis(PAGE_SIZE)
  }

  function resetOrdenacaoMunicipio() {
    setSortKeyMunicipio('votos')
    setSortDirMunicipio('desc')
  }

  function resetOrdenacaoBairro() {
    setSortKeyBairro('votos')
    setSortDirBairro('desc')
  }

  function resetOrdenacaoSecao() {
    setSortKeySecao('votos')
    setSortDirSecao('desc')
  }

  function limparDrilldown() {
    setMunicipioCodigo(null)
    setBairroNome(null)
    setExploreTab(null)
    setRankingState({
      query: '',
      filterMode: 'com-votos',
      sortOption: 'votos-desc',
      visibleCount: PAGE_SIZE,
    })
    rankingScrollRef.current = 0
    origemMunicipioRef.current = 'resultados'
    setMunicipioDetalheState(INITIAL_MUNICIPIO_DETALHE_STATE)
    setTerritorioStack([])
    resetOrdenacaoMunicipio()
    resetOrdenacaoBairro()
    resetOrdenacaoSecao()
    resetLista()
  }

  function trocarCargo(novoCargo: string) {
    setCargo(novoCargo)
    setCandidatoId('')
    limparDrilldown()
  }

  function trocarCandidato(id: string) {
    setCandidatoId(id)
    setPickerAberto(false)
    setFiltrosAbertos(false)
    limparDrilldown()
  }

  function rolarParaExploracao() {
    window.requestAnimationFrame(() => {
      exploreDetailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    })
  }

  function abrirMunicipio(
    codigo: string,
    origem: 'ranking' | 'mapa' | 'resultados' = 'resultados',
  ) {
    if (origem === 'ranking') {
      rankingScrollRef.current = window.scrollY
    }
    origemMunicipioRef.current = origem
    setMapaAberto(false)
    setRankingAberto(false)
    setMunicipioCodigo(codigo)
    setBairroNome(null)
    setMunicipioDetalheState(INITIAL_MUNICIPIO_DETALHE_STATE)
    setTerritorioStack([])
    setExploreTab('bairros')
    resetOrdenacaoBairro()
    resetOrdenacaoSecao()
    resetLista()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function abrirBairro(nome: string) {
    setBairroNome(nome)
    setExploreTab('bairros')
    resetOrdenacaoSecao()
    resetLista()
  }

  function voltarBairros() {
    setBairroNome(null)
    resetOrdenacaoSecao()
    resetLista()
  }

  function voltarMunicipios() {
    const origem = origemMunicipioRef.current
    origemMunicipioRef.current = 'resultados'
    setMunicipioCodigo(null)
    setBairroNome(null)
    resetOrdenacaoBairro()
    resetOrdenacaoSecao()
    resetLista()
    if (origem === 'ranking') {
      setRankingAberto(true)
      const savedScroll = rankingScrollRef.current
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: savedScroll, behavior: 'auto' })
      })
    } else if (origem === 'mapa') {
      setMapaAberto(true)
    }
  }

  function abrirRankingView() {
    setMapaAberto(false)
    setRankingAberto(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleSelectExploreTab(tab: ExploreTab) {
    if (tab === 'mapa') {
      setRankingAberto(false)
      setMapaAberto(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (tab === 'municipios') {
      abrirRankingView()
      return
    }
    if (exploreTab === tab) {
      setExploreTab(null)
      return
    }
    setExploreTab(tab)
    rolarParaExploracao()
  }

  function ordenarMunicipio(key: SortKeyMunicipio) {
    if (sortKeyMunicipio === key) {
      setSortDirMunicipio((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKeyMunicipio(key)
      setSortDirMunicipio(defaultDir(key))
    }
    setVisiveis(PAGE_SIZE)
  }

  function ordenarBairro(key: SortKeyBairro) {
    if (sortKeyBairro === key) {
      setSortDirBairro((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKeyBairro(key)
      setSortDirBairro(defaultDir(key))
    }
    setVisiveis(PAGE_SIZE)
  }

  function ordenarSecao(key: SortKeySecao) {
    if (sortKeySecao === key) {
      setSortDirSecao((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKeySecao(key)
      setSortDirSecao(defaultDir(key))
    }
    setVisiveis(PAGE_SIZE)
  }

  function carregarMais() {
    setVisiveis((n) => n + PAGE_SIZE)
  }

  const savedEntryId = candidato ? `cand:${candidato.cargo}:${candidato.numero}` : null
  const isSaved = savedEntryId ? savedIds.has(savedEntryId) : false

  function handleToggleSave() {
    if (!candidato || !userId || !savedEntryId) return
    toggleSavedConsultation(userId, {
      id: savedEntryId,
      module: 'resultados',
      title: nomeProprio(candidato.nome),
      context: [candidato.partido, nomeProprio(candidato.cargo)].filter(Boolean).join(' · '),
      href: `/app/resultados?candidato=${encodeURIComponent(candidato.nome)}&cargo=${encodeURIComponent(candidato.cargo)}`,
    })
  }

  async function handleShare() {
    if (!candidato || typeof window === 'undefined') return
    const url = `${window.location.origin}/app/resultados?candidato=${encodeURIComponent(candidato.nome)}&cargo=${encodeURIComponent(candidato.cargo)}`
    const title = `${nomeProprio(candidato.nome)} · Resultados eleitorais · Cockpit`

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url })
        return
      } catch {
        // Usuário cancelou ou ambiente não permitiu Web Share — cai no clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      setShareFeedback(true)
      window.setTimeout(() => setShareFeedback(false), 2000)
    } catch {
      // Clipboard indisponível
    }
  }

  const anoEleicao = extrairAnoEleicao(payload?.meta.eleicao)

  const placeholderBusca =
    nivel === 'secao'
      ? 'Buscar seção ou local'
      : nivel === 'bairro'
        ? 'Buscar bairro'
        : 'Buscar município'

  const selectClass =
    'min-h-[48px] w-full appearance-none rounded-cx-input border border-mist bg-pure py-2.5 pl-10 pr-9 font-ui text-[15px] font-medium text-carbon outline-none transition-[border-color,box-shadow] duration-cx-micro focus:border-gold focus:ring-2 focus:ring-gold/20'

  const locaisMap = useMemo(() => {
    const map = new Map<number, ResultadoSecao2026Payload['locais'][number]>()
    if (!payload) return map
    for (const l of payload.locais) map.set(l.id, l)
    return map
  }, [payload])

  const secoesDoMunicipioSel = useMemo(
    () => (municipioCodigo ? secoes.filter((s) => s.m === municipioCodigo) : []),
    [municipioCodigo, secoes],
  )

  const municipiosParaRanking = useMemo(() => {
    if (!payload) return []
    const porCodigo = new Map(municipios.map((m) => [m.codigo, m]))
    const lista = municipios.map((m) => ({
      codigo: m.codigo,
      nome: m.nome,
      votos: m.votos,
      pctTotal: m.pctTotal,
      secoes: m.secoes,
      secoesComVoto: m.secoesComVoto,
      semDados: false,
    }))
    // Diferencia municípios presentes na malha/base mas sem registro nas seções (semDados)
    for (const munBase of payload.municipios) {
      if (!porCodigo.has(munBase.codigo)) {
        lista.push({
          codigo: munBase.codigo,
          nome: munBase.nome,
          votos: 0,
          pctTotal: 0,
          secoes: 0,
          secoesComVoto: 0,
          semDados: true,
        })
      }
    }
    return lista
  }, [municipios, payload])

  const showRankingSection =
    exploreTab === 'municipios' || exploreTab === 'bairros'

  // Modo dedicado do Ranking de Municípios — preserva candidato, filtros, ordenação e rolagem
  if (rankingAberto && candidato && resumo && payload) {
    return (
      <>
        <RankingMunicipiosView
          candidato={{
            nome: candidato.nome,
            numero: candidato.numero,
            partido: candidato.partido,
            cargo: candidato.cargo,
            sq: candidato.sq,
          }}
          anoEleicao={anoEleicao}
          totalVotos={resumo.votos}
          totalMunicipiosBase={payload.meta.totalMunicipios}
          municipios={municipiosParaRanking}
          state={rankingState}
          onStateChange={setRankingState}
          canSave={Boolean(userId)}
          isSaved={isSaved}
          shareFeedback={shareFeedback}
          onBack={() => setRankingAberto(false)}
          onAlterarCandidato={() => setPickerAberto(true)}
          onToggleSave={handleToggleSave}
          onShare={() => void handleShare()}
          onSelecionarMunicipio={(codigo) => abrirMunicipio(codigo, 'ranking')}
        />

        <CandidatePickerSheet
          open={pickerAberto}
          candidatos={candidatosPorCargo}
          selectedId={candidatoId}
          cargoContexto={cargo}
          onClose={() => setPickerAberto(false)}
          onSelect={(id) => {
            setCandidatoId(id)
            setPickerAberto(false)
            setMunicipioCodigo(null)
            setBairroNome(null)
            setRankingState({
              query: '',
              filterMode: 'com-votos',
              sortOption: 'votos-desc',
              visibleCount: PAGE_SIZE,
            })
            rankingScrollRef.current = 0
            resetLista()
          }}
        />
      </>
    )
  }

  function pushTerritorioNivel(nivel: TerritorioNivel) {
    const currentScroll = window.scrollY
    setTerritorioStack((prev) => [
      ...prev,
      {
        nivel,
        listState: { ...INITIAL_TERRITORIO_LIST_STATE },
        returnScrollY: currentScroll,
      },
    ])
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function popTerritorioNivel() {
    setTerritorioStack((prev) => {
      if (prev.length === 0) return prev
      const popped = prev[prev.length - 1]
      const next = prev.slice(0, -1)
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: popped.returnScrollY, behavior: 'auto' })
      })
      return next
    })
  }

  function voltarParaMunicipioDoTerritorio() {
    setTerritorioStack((prev) => {
      const savedScroll = prev[0]?.returnScrollY ?? 0
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: savedScroll, behavior: 'auto' })
      })
      return []
    })
  }

  // Modo dedicado do Detalhamento Territorial (Bairro → Local de votação → Seção)
  if (
    !rankingAberto &&
    !mapaAberto &&
    municipioSel &&
    candidato &&
    payload &&
    territorioStack.length > 0
  ) {
    const topo = territorioStack[territorioStack.length - 1]
    return (
      <TerritorioDetalheView
        nivel={topo.nivel}
        candidato={{
          nome: candidato.nome,
          numero: candidato.numero,
          partido: candidato.partido,
          cargo: candidato.cargo,
          sq: candidato.sq,
        }}
        anoEleicao={anoEleicao}
        municipio={{
          codigo: municipioSel.codigo,
          nome: municipioSel.nome,
          votos: municipioSel.votos,
        }}
        payload={payload}
        secoesMunicipio={secoesDoMunicipioSel}
        locaisMap={locaisMap}
        listState={topo.listState}
        onListStateChange={(nextListState) =>
          setTerritorioStack((prev) =>
            prev.map((entry, idx) =>
              idx === prev.length - 1 ? { ...entry, listState: nextListState } : entry,
            ),
          )
        }
        canSave={Boolean(userId)}
        isSaved={isSaved}
        shareFeedback={shareFeedback}
        onBack={popTerritorioNivel}
        onIrParaMunicipio={voltarParaMunicipioDoTerritorio}
        onIrParaBairro={(bairro) => {
          const idxExistente = territorioStack.findIndex(
            (e) => e.nivel.tipo === 'bairro' && e.nivel.bairro === bairro,
          )
          if (idxExistente >= 0) {
            setTerritorioStack((prev) => prev.slice(0, idxExistente + 1))
            window.scrollTo({ top: 0, behavior: 'auto' })
          } else {
            pushTerritorioNivel({ tipo: 'bairro', bairro })
          }
        }}
        onIrParaLocal={(localKey, bairro) => {
          const idxExistente = territorioStack.findIndex(
            (e) => e.nivel.tipo === 'local' && e.nivel.localKey === localKey,
          )
          if (idxExistente >= 0) {
            setTerritorioStack((prev) => prev.slice(0, idxExistente + 1))
            window.scrollTo({ top: 0, behavior: 'auto' })
          } else {
            pushTerritorioNivel({ tipo: 'local', localKey, bairro })
          }
        }}
        onIrParaSecao={(zona, secao, localKey, bairro) =>
          pushTerritorioNivel({ tipo: 'secao', zona, secao, localKey, bairro })
        }
        onToggleSave={handleToggleSave}
        onShare={() => void handleShare()}
      />
    )
  }

  // Modo dedicado do Detalhamento do Município (Bairros | Locais de votação | Seções)
  if (!rankingAberto && !mapaAberto && municipioSel && candidato && payload) {
    const backLabel =
      origemMunicipioRef.current === 'ranking'
        ? 'Voltar ao ranking'
        : origemMunicipioRef.current === 'mapa'
          ? 'Voltar ao mapa'
          : 'Voltar aos resultados'

    return (
      <MunicipioDetalheView
        candidato={{
          nome: candidato.nome,
          numero: candidato.numero,
          partido: candidato.partido,
          cargo: candidato.cargo,
          sq: candidato.sq,
        }}
        anoEleicao={anoEleicao}
        municipio={{
          codigo: municipioSel.codigo,
          nome: municipioSel.nome,
          votos: municipioSel.votos,
          pctTotal: municipioSel.pctTotal,
          secoes: municipioSel.secoes,
          secoesComVoto: municipioSel.secoesComVoto,
        }}
        secoesMunicipio={secoesDoMunicipioSel}
        locaisMap={locaisMap}
        state={municipioDetalheState}
        onStateChange={setMunicipioDetalheState}
        canSave={Boolean(userId)}
        isSaved={isSaved}
        shareFeedback={shareFeedback}
        backLabel={backLabel}
        onBack={voltarMunicipios}
        onToggleSave={handleToggleSave}
        onShare={() => void handleShare()}
        onAbrirBairro={(bairro) => pushTerritorioNivel({ tipo: 'bairro', bairro })}
        onAbrirLocal={(localKey, bairro) =>
          pushTerritorioNivel({ tipo: 'local', localKey, bairro })
        }
        onAbrirSecao={(zona, secao, localKey, bairro) =>
          pushTerritorioNivel({ tipo: 'secao', zona, secao, localKey, bairro })
        }
      />
    )
  }

  // Modo dedicado do Mapa Eleitoral — preserva integralmente candidato, contexto e navegação
  if (mapaAberto && candidato && resumo && payload) {
    return (
      <>
        <MapaEleitoralView
          candidato={{
            nome: candidato.nome,
            numero: candidato.numero,
            partido: candidato.partido,
            cargo: candidato.cargo,
            sq: candidato.sq,
          }}
          anoEleicao={anoEleicao}
          totalVotos={resumo.votos}
          municipiosComVoto={municipiosComVoto}
          totalMunicipios={payload.meta.totalMunicipios}
          municipios={municipios.map((m) => ({
            codigo: m.codigo,
            nome: m.nome,
            votos: m.votos,
            pctTotal: m.pctTotal,
            secoes: m.secoes,
            secoesComVoto: m.secoesComVoto,
          }))}
          canSave={Boolean(userId)}
          isSaved={isSaved}
          shareFeedback={shareFeedback}
          onBack={() => setMapaAberto(false)}
          onAlterarCandidato={() => setPickerAberto(true)}
          onToggleSave={handleToggleSave}
          onShare={() => void handleShare()}
          onSelecionarMunicipio={(codigo) => abrirMunicipio(codigo, 'mapa')}
        />

        <CandidatePickerSheet
          open={pickerAberto}
          candidatos={candidatosPorCargo}
          selectedId={candidatoId}
          cargoContexto={cargo}
          onClose={() => setPickerAberto(false)}
          onSelect={(id) => {
            setCandidatoId(id)
            setPickerAberto(false)
            setMunicipioCodigo(null)
            setBairroNome(null)
            resetLista()
          }}
        />
      </>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1040px] space-y-5">
      {/* Header compacto mobile — consistente com a Home */}
      <header className="flex items-center justify-between gap-2 md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/app"
            aria-label="Voltar ao início"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-carbon transition-colors duration-cx-press hover:bg-pure active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>

          <Link
            href="/app"
            className="inline-flex min-w-0 items-center gap-2 rounded-cx-input pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <span className="inline-flex h-[20px] shrink-0 items-end gap-[3px]" aria-hidden="true">
              <span className="h-[9px] w-[4px] rounded-[1.5px] bg-gold" />
              <span className="h-[14px] w-[4px] rounded-[1.5px] bg-gold" />
              <span className="h-[20px] w-[4px] rounded-[1.5px] bg-gold" />
            </span>
            <span className="truncate font-display text-[14px] font-bold uppercase tracking-[0.03em] text-carbon">
              Cockpit Eleitoral
            </span>
          </Link>
        </div>

        {candidato ? (
          <div className="flex shrink-0 items-center gap-1">
            {userId ? (
              <button
                type="button"
                onClick={handleToggleSave}
                aria-label={isSaved ? 'Remover dos salvos' : 'Salvar consulta'}
                aria-pressed={isSaved}
                className={[
                  'inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-cx-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                  isSaved
                    ? 'bg-gold-soft text-gold-text'
                    : 'text-carbon hover:bg-pure',
                ].join(' ')}
              >
                <Bookmark
                  className="h-[19px] w-[19px]"
                  fill={isSaved ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => void handleShare()}
              aria-label="Compartilhar consulta"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-carbon transition-colors duration-cx-press hover:bg-pure focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              {shareFeedback ? (
                <Check className="h-[19px] w-[19px] text-semantic-success" aria-hidden="true" />
              ) : (
                <Share2 className="h-[19px] w-[19px]" aria-hidden="true" />
              )}
            </button>
          </div>
        ) : null}
      </header>

      {/* Título da página + ações no desktop */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[26px] font-bold leading-[1.15] tracking-[-0.03em] text-carbon sm:text-[30px]">
            Resultados eleitorais
          </h1>
          <p className="mt-1 font-ui text-[14.5px] text-cx-slate sm:text-[15px]">
            {candidato
              ? 'Consulte o desempenho de candidatos e a distribuição dos votos.'
              : 'De quem você deseja consultar os resultados?'}
          </p>
        </div>

        {candidato ? (
          <div className="hidden items-center gap-2 md:flex">
            {userId ? (
              <Button
                variant="secondary"
                onClick={handleToggleSave}
                leftIcon={
                  <Bookmark
                    className="h-4 w-4"
                    fill={isSaved ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                }
                className={isSaved ? 'border-gold/50 bg-gold-soft text-gold-text' : ''}
              >
                {isSaved ? 'Salvo' : 'Salvar'}
              </Button>
            ) : null}
            <Button
              variant="secondary"
              onClick={() => void handleShare()}
              leftIcon={
                shareFeedback ? (
                  <Check className="h-4 w-4 text-semantic-success" aria-hidden="true" />
                ) : (
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                )
              }
            >
              {shareFeedback ? 'Link copiado' : 'Compartilhar'}
            </Button>
          </div>
        ) : null}
      </div>

      {loading ? (
        <ResultadosSkeleton />
      ) : erro || !payload ? (
        <ErrorState
          title="Não foi possível carregar os resultados"
          message={
            erro ||
            'A base de resultados eleitorais não está disponível no momento.'
          }
          action={
            <Button variant="primary" onClick={() => void carregarDados()}>
              Tentar novamente
            </Button>
          }
        />
      ) : (
        <>
          {/* MOMENTO 01 — CONSULTA (Compacto após seleção; aberto no estado inicial) */}
          {candidato && !filtrosAbertos ? (
            <Card padding="none" className="px-4 py-3 sm:px-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5">
                  <span className="inline-flex items-center gap-1.5 font-ui text-[13px] text-cx-slate">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-cx-slate" aria-hidden="true" />
                    <span className="font-semibold text-carbon cx-tabular">{anoEleicao}</span>
                  </span>
                  <span className="inline-flex min-w-0 items-center gap-1.5 font-ui text-[13px] text-cx-slate">
                    <Briefcase className="h-3.5 w-3.5 shrink-0 text-cx-slate" aria-hidden="true" />
                    <span className="truncate font-semibold text-carbon">
                      {nomeProprio(candidato.cargo)}
                    </span>
                  </span>
                  <span className="inline-flex min-w-0 items-center gap-1.5 font-ui text-[13px] text-cx-slate">
                    <UserRound className="h-3.5 w-3.5 shrink-0 text-cx-slate" aria-hidden="true" />
                    <span className="truncate font-semibold text-carbon">
                      {nomeProprio(candidato.nome)}
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setFiltrosAbertos(true)}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-mist bg-cloud px-3.5 font-ui text-[13px] font-semibold text-carbon transition-colors duration-cx-press hover:border-cx-slate/35 hover:bg-pure focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Alterar
                </button>
              </div>
            </Card>
          ) : (
            <Card padding="md" className="space-y-4 sm:p-5">
              {/* Linha Eleição + Cargo */}
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-3 sm:grid-cols-[140px_minmax(0,1fr)]">
                <div>
                  <span className="mb-1.5 block font-ui text-[12.5px] font-medium text-cx-slate">
                    Eleição
                  </span>
                  <div className="inline-flex min-h-[48px] w-full items-center gap-2 rounded-cx-input border border-mist bg-cloud/70 px-3.5 font-ui text-[15px] font-semibold text-carbon cx-tabular">
                    <Calendar className="h-4 w-4 shrink-0 text-gold-text" aria-hidden="true" />
                    <span>{anoEleicao}</span>
                  </div>
                </div>

                <label className="relative block min-w-0">
                  <span className="mb-1.5 block font-ui text-[12.5px] font-medium text-cx-slate">
                    Cargo
                  </span>
                  <div className="relative">
                    <Briefcase
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-slate"
                      aria-hidden="true"
                    />
                    <select
                      value={cargo}
                      onChange={(e) => trocarCargo(e.target.value)}
                      className={selectClass}
                    >
                      <option value="">Todos os cargos</option>
                      {cargos.map((c) => (
                        <option key={c} value={c}>
                          {nomeProprio(c)}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-slate"
                      aria-hidden="true"
                    />
                  </div>
                </label>
              </div>

              {/* Campo único pesquisável de Candidato (abre Bottom Sheet) */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="font-ui text-[12.5px] font-medium text-cx-slate">
                    Candidato
                  </span>
                  {candidato ? (
                    <button
                      type="button"
                      onClick={() => setFiltrosAbertos(false)}
                      className="font-ui text-[12.5px] font-semibold text-gold-text hover:text-carbon"
                    >
                      Fechar filtros
                    </button>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => setPickerAberto(true)}
                  disabled={candidatosPorCargo.length === 0}
                  className={[
                    'flex min-h-[50px] w-full items-center gap-3 rounded-cx-input border bg-pure px-3.5 text-left',
                    'transition-[border-color,box-shadow] duration-cx-micro ease-cx-out',
                    'hover:border-cx-slate/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                    'disabled:cursor-not-allowed disabled:opacity-60',
                    candidato ? 'border-gold/70' : 'border-mist',
                  ].join(' ')}
                >
                  <Search className="h-[18px] w-[18px] shrink-0 text-cx-slate" aria-hidden="true" />
                  <span
                    className={[
                      'min-w-0 flex-1 truncate font-ui text-[15px]',
                      candidato ? 'font-semibold text-carbon' : 'text-cx-slate',
                    ].join(' ')}
                  >
                    {candidato
                      ? `${nomeProprio(candidato.nome)} (${candidato.numero})`
                      : 'Buscar por nome, número ou partido'}
                  </span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-cx-slate"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </Card>
          )}

          {/* Orientação limpa no estado inicial (sem gráficos vazios ou números zerados) */}
          {!candidato ? (
            <div className="px-1 pt-2 text-center sm:pt-4">
              <p className="font-display text-[16px] font-semibold text-carbon">
                Conheça os resultados eleitorais
              </p>
              <p className="mx-auto mt-1 max-w-[38ch] font-ui text-[14px] leading-[1.5] text-cx-slate">
                Consulte a votação, a presença nos municípios e os resultados por bairro e seção.
              </p>
            </div>
          ) : null}

          <CandidatePickerSheet
            open={pickerAberto}
            candidatos={candidatosPorCargo}
            selectedId={candidatoId}
            cargoContexto={cargo}
            onClose={() => setPickerAberto(false)}
            onSelect={trocarCandidato}
          />

          {/* MOMENTO 02 — RESPOSTA + MOMENTO 03 — EXPLORAÇÃO */}
          {candidato && resumo ? (
            <div className="cx-enter space-y-5">
              {/* Card principal Carbon & Gold */}
              <CandidateOverviewCard
                nome={candidato.nome}
                numero={candidato.numero}
                partido={candidato.partido}
                cargo={candidato.cargo}
                sq={candidato.sq}
                situacao={situacaoFormatada}
                votos={resumo.votos}
                municipiosComVoto={municipiosComVoto}
                totalMunicipios={payload.meta.totalMunicipios}
                secoesComVoto={resumo.secoesComVoto}
                mediaSecao={resumo.mediaSecao}
              />

              {/* Distribuição dos votos (factual + barra única, sem rosca redundante) */}
              {distribuicao ? (
                <VoteDistributionCard
                  totalVotos={resumo.votos}
                  topMunicipios={distribuicao.topMunicipios}
                  outrosVotos={distribuicao.outrosVotos}
                  outrosQuantidade={distribuicao.outrosQuantidade}
                  onSelecionarMunicipio={abrirMunicipio}
                  onVerRankingCompleto={abrirRankingView}
                />
              ) : null}

              {/* MOMENTO 03 — EXPLORE OS RESULTADOS (Divulgação progressiva) */}
              <ExploreSection
                activeTab={exploreTab}
                selectedMunicipioName={municipioSel?.nome ?? null}
                municipiosComVoto={municipiosComVoto}
                onSelectTab={handleSelectExploreTab}
              />

              {/* Área de aprofundamento sob demanda */}
              <div ref={exploreDetailRef} className="space-y-4">
                {showRankingSection ? (
                  <div className="cx-enter min-w-0 space-y-3">
                    <Card padding="md" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                      <div>
                        {nivel === 'secao' && municipioSel && bairroSel ? (
                          <>
                            <button
                              type="button"
                              onClick={voltarBairros}
                              className="mb-1 inline-flex min-h-[32px] items-center gap-1 font-ui text-[12.5px] font-medium text-cx-slate transition hover:text-carbon"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                              Voltar aos bairros
                            </button>
                            <h3 className="font-display text-[16px] font-bold text-carbon">
                              Seções · {formatarNomeTerritorio(bairroSel.nome)}
                            </h3>
                            <p className="font-ui text-[12.5px] text-cx-slate">
                              {formatarNomeTerritorio(municipioSel.nome)} · {secoesBairro.length}{' '}
                              seções ·{' '}
                              <span className="cx-tabular">
                                {formatarVotos2026(bairroSel.votos)}
                              </span>{' '}
                              votos no bairro
                            </p>
                          </>
                        ) : nivel === 'bairro' && municipioSel ? (
                          <>
                            <button
                              type="button"
                              onClick={voltarMunicipios}
                              className="mb-1 inline-flex min-h-[32px] items-center gap-1 font-ui text-[12.5px] font-medium text-cx-slate transition hover:text-carbon"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                              {origemMunicipioRef.current === 'ranking'
                                ? 'Voltar ao ranking'
                                : 'Trocar município'}
                            </button>
                            <h3 className="font-display text-[16px] font-bold text-carbon">
                              Bairros em {formatarNomeTerritorio(municipioSel.nome)}
                            </h3>
                            <p className="font-ui text-[12.5px] text-cx-slate">
                              {bairros.length} bairros ·{' '}
                              <span className="cx-tabular">
                                {formatarVotos2026(municipioSel.votos)}
                              </span>{' '}
                              votos do candidato na cidade · toque para ver seções
                            </p>
                          </>
                        ) : exploreTab === 'bairros' ? (
                          <>
                            <h3 className="font-display text-[16px] font-bold text-carbon">
                              Escolha um município
                            </h3>
                            <p className="font-ui text-[12.5px] text-cx-slate">
                              Selecione um município abaixo para detalhar os votos por bairro e seção.
                            </p>
                          </>
                        ) : (
                          <>
                            <h3 className="font-display text-[16px] font-bold text-carbon">
                              Ranking por município
                            </h3>
                            <p className="font-ui text-[12.5px] text-cx-slate">
                              {municipios.length} municípios · toque em um município para ver bairros e seções
                            </p>
                          </>
                        )}
                      </div>

                      <div className="flex w-full flex-col gap-2 sm:max-w-[300px]">
                        <div className="relative">
                          <Search
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-slate"
                            aria-hidden="true"
                          />
                          <input
                            value={busca}
                            onChange={(e) => {
                              setBusca(e.target.value)
                              setVisiveis(PAGE_SIZE)
                            }}
                            placeholder={placeholderBusca}
                            className="min-h-[44px] w-full rounded-cx-input border border-mist bg-cloud/70 py-2 pl-9 pr-3 font-ui text-[14px] text-carbon placeholder:text-cx-slate outline-none transition focus:border-gold focus:bg-pure"
                          />
                        </div>

                        {nivel === 'municipio' ? (
                          <div className="flex gap-2 md:hidden">
                            <select
                              value={sortKeyMunicipio}
                              onChange={(e) => {
                                const key = e.target.value as SortKeyMunicipio
                                setSortKeyMunicipio(key)
                                setSortDirMunicipio(defaultDir(key))
                                setVisiveis(PAGE_SIZE)
                              }}
                              className="h-10 min-w-0 flex-1 rounded-cx-input border border-mist bg-pure px-2.5 font-ui text-[13px] text-carbon outline-none focus:border-gold"
                              aria-label="Ordenar municípios por"
                            >
                              <option value="votos">Ordenar por votos</option>
                              <option value="nome">Município</option>
                              <option value="pctTotal">% dos votos</option>
                              <option value="secoesComVoto">Seções c/ voto</option>
                              <option value="secoes">Total de seções</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                setSortDirMunicipio((d) => (d === 'asc' ? 'desc' : 'asc'))
                                setVisiveis(PAGE_SIZE)
                              }}
                              className="inline-flex h-10 shrink-0 items-center gap-1 rounded-cx-input border border-mist bg-pure px-3 font-ui text-[12.5px] font-medium text-carbon"
                              aria-label="Inverter ordem"
                            >
                              {sortDirMunicipio === 'asc' ? (
                                <ArrowUp className="h-3.5 w-3.5 text-gold-text" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="h-3.5 w-3.5 text-gold-text" aria-hidden="true" />
                              )}
                              {sortKeyMunicipio === 'nome'
                                ? sortDirMunicipio === 'asc'
                                  ? 'A–Z'
                                  : 'Z–A'
                                : sortDirMunicipio === 'desc'
                                  ? 'Maior'
                                  : 'Menor'}
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </Card>

                    {/* Lista Mobile */}
                    <Card padding="none" className="overflow-hidden md:hidden">
                      {nivel === 'secao' ? (
                        listaSecoes.length === 0 ? (
                          <p className="px-4 py-10 text-center font-ui text-[14px] text-cx-slate">
                            Nenhuma seção encontrada.
                          </p>
                        ) : (
                          <ul className="divide-y divide-mist/70">
                            {listaSecoes.map((s, i) => (
                              <li key={`${s.zona}-${s.secao}-${s.localId ?? 'x'}`} className="px-4 py-3.5">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="font-ui text-[13.5px] font-semibold leading-tight text-carbon">
                                      <span className="mr-2 cx-tabular text-cx-slate">{i + 1}.</span>
                                      Seção {s.secao}
                                      <span className="font-normal text-cx-slate"> · Z{s.zona}</span>
                                    </p>
                                    <p className="mt-0.5 truncate font-ui text-[12px] text-cx-slate">
                                      {s.localNome}
                                    </p>
                                  </div>
                                  <div className="shrink-0 text-right cx-tabular">
                                    <p className="font-ui text-[13.5px] font-semibold text-carbon">
                                      {formatarVotos2026(s.votos)}
                                    </p>
                                    <p className="font-ui text-[11.5px] text-cx-slate">
                                      {formatarPct2026(s.pctBairro)}
                                    </p>
                                  </div>
                                </div>
                                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-cloud">
                                  <div
                                    className="h-full rounded-full bg-gold"
                                    style={{ width: `${Math.max(4, (s.votos / maxVotos) * 100)}%` }}
                                  />
                                </div>
                              </li>
                            ))}
                          </ul>
                        )
                      ) : nivel === 'bairro' ? (
                        listaBairros.length === 0 ? (
                          <p className="px-4 py-10 text-center font-ui text-[14px] text-cx-slate">
                            Nenhum bairro encontrado.
                          </p>
                        ) : (
                          <ul className="divide-y divide-mist/70">
                            {listaBairros.map((b, i) => (
                              <li key={b.nome}>
                                <button
                                  type="button"
                                  onClick={() => abrirBairro(b.nome)}
                                  className="w-full px-4 py-3.5 text-left transition-colors hover:bg-cloud/60 active:bg-cloud"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <p className="font-ui text-[13.5px] font-semibold leading-tight text-carbon">
                                        <span className="mr-2 cx-tabular text-cx-slate">{i + 1}.</span>
                                        {formatarNomeTerritorio(b.nome)}
                                      </p>
                                      <p className="mt-0.5 font-ui text-[12px] text-cx-slate cx-tabular">
                                        {formatarPct2026(b.pctMunicipio)} dos votos na cidade ·{' '}
                                        {b.secoesComVoto}/{b.secoes} seções
                                      </p>
                                    </div>
                                    <p className="shrink-0 font-ui text-[13.5px] font-semibold cx-tabular text-carbon">
                                      {formatarVotos2026(b.votos)}
                                    </p>
                                  </div>
                                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-cloud">
                                    <div
                                      className="h-full rounded-full bg-gold"
                                      style={{ width: `${Math.max(4, (b.votos / maxVotos) * 100)}%` }}
                                    />
                                  </div>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )
                      ) : listaMunicipios.length === 0 ? (
                        <p className="px-4 py-10 text-center font-ui text-[14px] text-cx-slate">
                          Nenhum município encontrado.
                        </p>
                      ) : (
                        <ul className="divide-y divide-mist/70">
                          {listaMunicipios.map((m, i) => (
                            <li key={m.codigo}>
                              <button
                                type="button"
                                onClick={() => abrirMunicipio(m.codigo)}
                                className="w-full px-4 py-3.5 text-left transition-colors hover:bg-cloud/60 active:bg-cloud"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="font-ui text-[13.5px] font-semibold leading-tight text-carbon">
                                      <span className="mr-2 cx-tabular text-cx-slate">{i + 1}.</span>
                                      {formatarNomeTerritorio(m.nome)}
                                    </p>
                                    <p className="mt-0.5 font-ui text-[12px] text-cx-slate cx-tabular">
                                      {formatarPct2026(m.pctTotal)} · {m.secoesComVoto}/{m.secoes} seções
                                    </p>
                                  </div>
                                  <p className="shrink-0 font-ui text-[13.5px] font-semibold cx-tabular text-carbon">
                                    {formatarVotos2026(m.votos)}
                                  </p>
                                </div>
                                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-cloud">
                                  <div
                                    className="h-full rounded-full bg-gold"
                                    style={{ width: `${Math.max(4, (m.votos / maxVotos) * 100)}%` }}
                                  />
                                </div>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}

                      {temMais || listaLen > 0 ? (
                        <div className="border-t border-mist px-4 py-4">
                          <p className="text-center font-ui text-[12px] text-cx-slate cx-tabular">
                            Exibindo {listaLen} de {totalLista}
                          </p>
                          {temMais ? (
                            <Button
                              variant="secondary"
                              fullWidth
                              onClick={carregarMais}
                              rightIcon={<ChevronDown className="h-4 w-4" aria-hidden="true" />}
                              className="mt-3"
                            >
                              Carregar mais
                            </Button>
                          ) : null}
                        </div>
                      ) : null}
                    </Card>

                    {/* Tabela Desktop */}
                    <Card padding="none" className="hidden overflow-hidden md:block">
                      <div className="min-w-0 overflow-x-auto">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="border-b border-mist bg-cloud/80 font-ui text-[11px] font-semibold tracking-wide">
                              <th className="px-4 py-3.5 font-semibold uppercase text-cx-slate">#</th>
                              {nivel === 'secao' ? (
                                <>
                                  <SortTh
                                    label="Seção"
                                    active={sortKeySecao === 'secao'}
                                    dir={sortDirSecao}
                                    onClick={() => ordenarSecao('secao')}
                                  />
                                  <SortTh
                                    label="Local"
                                    active={sortKeySecao === 'localNome'}
                                    dir={sortDirSecao}
                                    onClick={() => ordenarSecao('localNome')}
                                  />
                                  <SortTh
                                    label="Distribuição"
                                    active={sortKeySecao === 'votos'}
                                    dir={sortDirSecao}
                                    onClick={() => ordenarSecao('votos')}
                                  />
                                  <SortTh
                                    label="Votos"
                                    active={sortKeySecao === 'votos'}
                                    dir={sortDirSecao}
                                    align="right"
                                    onClick={() => ordenarSecao('votos')}
                                  />
                                  <SortTh
                                    label="%"
                                    active={sortKeySecao === 'pctBairro'}
                                    dir={sortDirSecao}
                                    align="right"
                                    onClick={() => ordenarSecao('pctBairro')}
                                  />
                                </>
                              ) : nivel === 'bairro' ? (
                                <>
                                  <SortTh
                                    label="Bairro"
                                    active={sortKeyBairro === 'nome'}
                                    dir={sortDirBairro}
                                    onClick={() => ordenarBairro('nome')}
                                  />
                                  <SortTh
                                    label="Distribuição"
                                    active={sortKeyBairro === 'votos'}
                                    dir={sortDirBairro}
                                    onClick={() => ordenarBairro('votos')}
                                  />
                                  <SortTh
                                    label="Votos"
                                    active={sortKeyBairro === 'votos'}
                                    dir={sortDirBairro}
                                    align="right"
                                    onClick={() => ordenarBairro('votos')}
                                  />
                                  <SortTh
                                    label="% na cidade"
                                    active={sortKeyBairro === 'pctMunicipio'}
                                    dir={sortDirBairro}
                                    align="right"
                                    onClick={() => ordenarBairro('pctMunicipio')}
                                  />
                                  <SortTh
                                    label="Seções"
                                    active={
                                      sortKeyBairro === 'secoesComVoto' || sortKeyBairro === 'secoes'
                                    }
                                    dir={sortDirBairro}
                                    align="right"
                                    onClick={() => ordenarBairro('secoesComVoto')}
                                  />
                                </>
                              ) : (
                                <>
                                  <SortTh
                                    label="Município"
                                    active={sortKeyMunicipio === 'nome'}
                                    dir={sortDirMunicipio}
                                    onClick={() => ordenarMunicipio('nome')}
                                  />
                                  <SortTh
                                    label="Distribuição"
                                    active={sortKeyMunicipio === 'votos'}
                                    dir={sortDirMunicipio}
                                    onClick={() => ordenarMunicipio('votos')}
                                  />
                                  <SortTh
                                    label="Votos"
                                    active={sortKeyMunicipio === 'votos'}
                                    dir={sortDirMunicipio}
                                    align="right"
                                    onClick={() => ordenarMunicipio('votos')}
                                  />
                                  <SortTh
                                    label="%"
                                    active={sortKeyMunicipio === 'pctTotal'}
                                    dir={sortDirMunicipio}
                                    align="right"
                                    onClick={() => ordenarMunicipio('pctTotal')}
                                  />
                                  <SortTh
                                    label="Seções"
                                    active={
                                      sortKeyMunicipio === 'secoesComVoto' ||
                                      sortKeyMunicipio === 'secoes'
                                    }
                                    dir={sortDirMunicipio}
                                    align="right"
                                    onClick={() => ordenarMunicipio('secoesComVoto')}
                                  />
                                </>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {nivel === 'secao'
                              ? listaSecoes.map((s, i) => (
                                  <tr
                                    key={`${s.zona}-${s.secao}-${s.localId ?? 'x'}`}
                                    className="border-b border-mist/70 last:border-0 hover:bg-cloud/50"
                                  >
                                    <td className="px-4 py-2.5 font-ui text-[13px] cx-tabular text-cx-slate">
                                      {i + 1}
                                    </td>
                                    <td className="px-4 py-2.5 font-ui text-[13px] font-medium cx-tabular text-carbon">
                                      {s.secao}
                                      <span className="ml-1.5 font-normal text-cx-slate">
                                        Z{s.zona}
                                      </span>
                                    </td>
                                    <td className="max-w-[280px] truncate px-4 py-2.5 font-ui text-[13px] text-carbon">
                                      {s.localNome}
                                    </td>
                                    <td className="px-4 py-2.5">
                                      <div className="h-1.5 w-full max-w-[160px] overflow-hidden rounded-full bg-cloud">
                                        <div
                                          className="h-full rounded-full bg-gold"
                                          style={{
                                            width: `${Math.max(4, (s.votos / maxVotos) * 100)}%`,
                                          }}
                                        />
                                      </div>
                                    </td>
                                    <td className="px-4 py-2.5 text-right font-ui text-[13px] font-medium cx-tabular text-carbon">
                                      {formatarVotos2026(s.votos)}
                                    </td>
                                    <td className="px-4 py-2.5 text-right font-ui text-[13px] cx-tabular text-cx-slate">
                                      {formatarPct2026(s.pctBairro)}
                                    </td>
                                  </tr>
                                ))
                              : nivel === 'bairro'
                                ? listaBairros.map((b, i) => (
                                    <tr
                                      key={b.nome}
                                      onClick={() => abrirBairro(b.nome)}
                                      className="cursor-pointer border-b border-mist/70 last:border-0 hover:bg-cloud/50"
                                    >
                                      <td className="px-4 py-2.5 font-ui text-[13px] cx-tabular text-cx-slate">
                                        {i + 1}
                                      </td>
                                      <td className="px-4 py-2.5 font-ui text-[13px] font-medium text-carbon">
                                        {formatarNomeTerritorio(b.nome)}
                                      </td>
                                      <td className="px-4 py-2.5">
                                        <div className="h-1.5 w-full max-w-[160px] overflow-hidden rounded-full bg-cloud">
                                          <div
                                            className="h-full rounded-full bg-gold"
                                            style={{
                                              width: `${Math.max(4, (b.votos / maxVotos) * 100)}%`,
                                            }}
                                          />
                                        </div>
                                      </td>
                                      <td className="px-4 py-2.5 text-right font-ui text-[13px] font-medium cx-tabular text-carbon">
                                        {formatarVotos2026(b.votos)}
                                      </td>
                                      <td className="px-4 py-2.5 text-right font-ui text-[13px] cx-tabular text-cx-slate">
                                        {formatarPct2026(b.pctMunicipio)}
                                      </td>
                                      <td className="px-4 py-2.5 text-right font-ui text-[13px] cx-tabular text-cx-slate">
                                        {b.secoesComVoto}/{b.secoes}
                                      </td>
                                    </tr>
                                  ))
                                : listaMunicipios.map((m, i) => (
                                    <tr
                                      key={m.codigo}
                                      onClick={() => abrirMunicipio(m.codigo)}
                                      className="cursor-pointer border-b border-mist/70 last:border-0 hover:bg-cloud/50"
                                    >
                                      <td className="px-4 py-2.5 font-ui text-[13px] cx-tabular text-cx-slate">
                                        {i + 1}
                                      </td>
                                      <td className="px-4 py-2.5 font-ui text-[13px] font-medium text-carbon">
                                        {formatarNomeTerritorio(m.nome)}
                                      </td>
                                      <td className="px-4 py-2.5">
                                        <div className="h-1.5 w-full max-w-[160px] overflow-hidden rounded-full bg-cloud">
                                          <div
                                            className="h-full rounded-full bg-gold"
                                            style={{
                                              width: `${Math.max(4, (m.votos / maxVotos) * 100)}%`,
                                            }}
                                          />
                                        </div>
                                      </td>
                                      <td className="px-4 py-2.5 text-right font-ui text-[13px] font-medium cx-tabular text-carbon">
                                        {formatarVotos2026(m.votos)}
                                      </td>
                                      <td className="px-4 py-2.5 text-right font-ui text-[13px] cx-tabular text-cx-slate">
                                        {formatarPct2026(m.pctTotal)}
                                      </td>
                                      <td className="px-4 py-2.5 text-right font-ui text-[13px] cx-tabular text-cx-slate">
                                        {m.secoesComVoto}/{m.secoes}
                                      </td>
                                    </tr>
                                  ))}
                            {listaLen === 0 ? (
                              <tr>
                                <td
                                  colSpan={6}
                                  className="px-4 py-12 text-center font-ui text-[14px] text-cx-slate"
                                >
                                  {nivel === 'secao'
                                    ? 'Nenhuma seção encontrada.'
                                    : nivel === 'bairro'
                                      ? 'Nenhum bairro encontrado.'
                                      : 'Nenhum município encontrado.'}
                                </td>
                              </tr>
                            ) : null}
                          </tbody>
                        </table>
                      </div>

                      {temMais || listaLen > 0 ? (
                        <div className="flex flex-col items-center gap-3 border-t border-mist px-4 py-4 sm:flex-row sm:justify-between">
                          <p className="font-ui text-[12px] text-cx-slate cx-tabular">
                            Exibindo {listaLen} de {totalLista}
                          </p>
                          {temMais ? (
                            <Button
                              variant="secondary"
                              onClick={carregarMais}
                              rightIcon={<ChevronDown className="h-4 w-4" aria-hidden="true" />}
                            >
                              Carregar mais
                            </Button>
                          ) : null}
                        </div>
                      ) : null}
                    </Card>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}
