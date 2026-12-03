'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  MapPin,
  Plus,
  Search,
  Share2,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react'
import { CandidatoAvatar } from '@/components/candidato-avatar'
import { Button, Card, ErrorState, Skeleton } from '@/components/ui'
import { nomeProprio } from '@/lib/comparativo-ui'
import {
  calcularResumoComparativo,
  compararPorBairro,
  compararPorLocal,
  compararPorMunicipio,
  compararPorSecao,
  CORES_COMPARATIVO,
  filtrarEOrdenarComparativoTerritorial,
  type ComparativoTerritorioSort,
  type LinhaTerritorialComparada,
} from '@/lib/comparativo-candidatos'
import {
  filtrarSecoes2026,
  formatarPct2026,
  formatarVotos2026,
  listarCandidatos2026,
  type ResultadoSecao2026Payload,
} from '@/lib/resultado-secao-2026'
import { formatarNomeTerritorio } from '@/lib/resultados-format'
import { fetchResultadoSecao2026 } from '@/lib/services/resultado-secao-2026'
import {
  isConsultationSaved,
  recordRecentConsultation,
  subscribeUserActivity,
  toggleSavedConsultation,
} from '@/lib/services/user-activity-store'

const MAX_COMPARADOS = CORES_COMPARATIVO.length
const PAGE_SIZE = 30

type TerritorioDrillNivel =
  | { tipo: 'municipios' }
  | { tipo: 'bairros'; municipioCodigo: string; municipioNome: string }
  | {
      tipo: 'locais'
      municipioCodigo: string
      municipioNome: string
      bairro: string | null
    }
  | {
      tipo: 'secoes'
      municipioCodigo: string
      municipioNome: string
      bairro: string | null
      localKey: string
      localNome: string
    }

const SORT_OPTIONS: ReadonlyArray<{
  value: ComparativoTerritorioSort
  label: string
  shortLabel: string
}> = [
  { value: 'total-desc', label: 'Maior votação combinada', shortLabel: 'Maior votação' },
  { value: 'diff-desc', label: 'Maior diferença (1º – 2º)', shortLabel: 'Maior diferença' },
  { value: 'ordem', label: 'Ordem alfabética / numérica', shortLabel: 'A–Z / Numérica' },
]

function nomeCurto(nome: string): string {
  const parts = nomeProprio(nome).split(' ').filter(Boolean)
  if (parts.length <= 2) return parts.join(' ')
  return `${parts[0]} ${parts[1]}`
}

function ComparativoSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1040px] space-y-3 pb-6">
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-72" />
      </div>
      <Skeleton className="h-[58px] w-full rounded-[16px]" />
      <Skeleton className="h-[210px] w-full rounded-[16px]" />
      <div className="grid grid-cols-2 gap-2.5">
        <Skeleton className="h-[88px] rounded-[16px]" />
        <Skeleton className="h-[88px] rounded-[16px]" />
      </div>
      <Skeleton className="h-[280px] w-full rounded-[16px]" />
    </div>
  )
}

interface ComparativosPanelProps {
  userId?: string | null
}

export function ComparativosPanel({ userId = null }: ComparativosPanelProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [payload, setPayload] = useState<ResultadoSecao2026Payload | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [erro, setErro] = useState<string | null>(null)

  const [cargoSelecionado, setCargoSelecionado] = useState<string>('')
  const [comparados, setComparados] = useState<number[]>([])
  const [municipioCodigo, setMunicipioCodigo] = useState<string>('')
  const [filtrosAbertos, setFiltrosAbertos] = useState<boolean>(true)
  const [buscaCandidato, setBuscaCandidato] = useState<string>('')

  // Estado da comparação territorial + pilha de drilldown
  const [drillStack, setDrillStack] = useState<
    Array<{ nivel: TerritorioDrillNivel; returnScrollY: number }>
  >([])
  const [queryTerritorio, setQueryTerritorio] = useState<string>('')
  const [sortTerritorio, setSortTerritorio] =
    useState<ComparativoTerritorioSort>('total-desc')
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE)
  const [sortSheetOpen, setSortSheetOpen] = useState<boolean>(false)

  const [isSaved, setIsSaved] = useState<boolean>(false)
  const [shareFeedback, setShareFeedback] = useState<boolean>(false)

  const hydratedRef = useRef<boolean>(false)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setErro(null)
    fetchResultadoSecao2026()
      .then((data) => {
        if (!alive) return
        setPayload(data)
      })
      .catch((e: unknown) => {
        if (!alive) return
        setErro(e instanceof Error ? e.message : 'Falha ao carregar resultados')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!sortSheetOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setSortSheetOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [sortSheetOpen])

  const candidatosOrdenados = useMemo(
    () => (payload ? listarCandidatos2026(payload) : []),
    [payload],
  )

  const cargos = useMemo(() => {
    const set = new Set(candidatosOrdenados.map((c) => c.cargo).filter(Boolean))
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [candidatosOrdenados])

  const municipios = useMemo(() => {
    if (!payload) return []
    return [...payload.municipios].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [payload])

  const locaisMap = useMemo(() => {
    const map = new Map<number, ResultadoSecao2026Payload['locais'][number]>()
    if (!payload) return map
    for (const l of payload.locais) map.set(l.id, l)
    return map
  }, [payload])

  // Hidratação inicial a partir da URL (quando compartilhado/salvo)
  useEffect(() => {
    if (!payload || hydratedRef.current) return
    hydratedRef.current = true

    const cargoUrl = searchParams.get('cargo')
    const candUrl = searchParams.get('c')
    const munUrl = searchParams.get('m')

    if (munUrl && payload.municipios.some((m) => m.codigo === munUrl)) {
      setMunicipioCodigo(munUrl)
    }
    if (cargoUrl && cargos.includes(cargoUrl)) {
      setCargoSelecionado(cargoUrl)
    } else if (cargos[0]) {
      setCargoSelecionado(cargos[0])
    }

    if (candUrl) {
      const idxs = candUrl
        .split(',')
        .map((v) => Number(v))
        .filter(
          (n) =>
            Number.isInteger(n) && n >= 0 && n < payload.candidatos.length,
        )
        .slice(0, MAX_COMPARADOS)
      if (idxs.length >= 2) {
        setComparados(idxs)
        setFiltrosAbertos(false)
      }
    }
  }, [cargos, payload, searchParams])

  const cargoAtivo = cargoSelecionado || cargos[0] || ''
  const anoEleicao = payload?.meta.eleicao || '2026'

  const municipioSel = useMemo(
    () => municipios.find((m) => m.codigo === municipioCodigo) ?? null,
    [municipioCodigo, municipios],
  )

  const disponiveis = useMemo(() => {
    if (!payload || !cargoAtivo) return []
    const q = buscaCandidato.trim().toLowerCase()
    return payload.candidatos
      .map((c, i) => ({ c, i }))
      .filter(({ c, i }) => {
        if (c.cargo !== cargoAtivo) return false
        if (comparados.includes(i)) return false
        if (!q) return true
        return (
          c.nome.toLowerCase().includes(q) ||
          (c.partido?.toLowerCase().includes(q) ?? false) ||
          c.numero.includes(q)
        )
      })
      .sort((a, b) => b.c.totalVotos - a.c.totalVotos)
  }, [buscaCandidato, cargoAtivo, comparados, payload])

  const secoesEscopo = useMemo(() => {
    if (!payload) return []
    return filtrarSecoes2026(payload.secoes, {
      municipio: municipioCodigo || null,
    })
  }, [municipioCodigo, payload])

  const pronto = comparados.length >= 2

  const resumo = useMemo(() => {
    if (!payload || !pronto) return null
    return calcularResumoComparativo(payload, secoesEscopo, comparados, cargoAtivo)
  }, [cargoAtivo, comparados, payload, pronto, secoesEscopo])

  const indicesOrdenados = useMemo(
    () => (resumo ? resumo.candidatos.map((c) => c.index) : []),
    [resumo],
  )

  // Salvos & Recentes
  const queryId = useMemo(() => {
    if (!pronto) return ''
    return `comp:${cargoAtivo}:${comparados.join('-')}:${municipioCodigo || 'all'}`
  }, [cargoAtivo, comparados, municipioCodigo, pronto])

  const shareHref = useMemo(() => {
    if (!pronto) return '/app/comparativos'
    const params = new URLSearchParams()
    params.set('cargo', cargoAtivo)
    params.set('c', comparados.join(','))
    if (municipioCodigo) params.set('m', municipioCodigo)
    return `/app/comparativos?${params.toString()}`
  }, [cargoAtivo, comparados, municipioCodigo, pronto])

  useEffect(() => {
    if (!userId || !queryId) {
      setIsSaved(false)
      return
    }
    const sync = () => setIsSaved(isConsultationSaved(userId, queryId))
    sync()
    return subscribeUserActivity(sync)
  }, [queryId, userId])

  useEffect(() => {
    if (!userId || !resumo || !queryId) return
    const nomes = resumo.candidatos.map((c) => nomeCurto(c.candidato.nome)).join(' × ')
    recordRecentConsultation(userId, {
      id: queryId,
      module: 'comparativos',
      title: nomes,
      context: [
        nomeProprio(cargoAtivo),
        municipioSel ? formatarNomeTerritorio(municipioSel.nome) : 'Todos os municípios',
      ].join(' · '),
      href: shareHref,
    })
  }, [cargoAtivo, municipioSel, queryId, resumo, shareHref, userId])

  // Nível territorial atual
  const nivelBase: TerritorioDrillNivel = useMemo(
    () =>
      municipioSel
        ? {
            tipo: 'bairros',
            municipioCodigo: municipioSel.codigo,
            municipioNome: municipioSel.nome,
          }
        : { tipo: 'municipios' },
    [municipioSel],
  )

  const nivelAtual: TerritorioDrillNivel =
    drillStack.length > 0 ? drillStack[drillStack.length - 1].nivel : nivelBase

  // Linhas territoriais comparadas para o nível atual
  const linhasTerritoriaisBase = useMemo<LinhaTerritorialComparada[]>(() => {
    if (!payload || !pronto || indicesOrdenados.length < 2) return []
    switch (nivelAtual.tipo) {
      case 'municipios':
        return compararPorMunicipio(payload, secoesEscopo, indicesOrdenados)
      case 'bairros': {
        const secoesMun = filtrarSecoes2026(payload.secoes, {
          municipio: nivelAtual.municipioCodigo,
        })
        return compararPorBairro(secoesMun, locaisMap, indicesOrdenados)
      }
      case 'locais': {
        const secoesMun = filtrarSecoes2026(payload.secoes, {
          municipio: nivelAtual.municipioCodigo,
        })
        return compararPorLocal(secoesMun, locaisMap, indicesOrdenados, nivelAtual.bairro)
      }
      case 'secoes': {
        const secoesMun = filtrarSecoes2026(payload.secoes, {
          municipio: nivelAtual.municipioCodigo,
        })
        return compararPorSecao(secoesMun, locaisMap, indicesOrdenados, {
          bairro: nivelAtual.bairro,
          localKey: nivelAtual.localKey,
        })
      }
    }
  }, [indicesOrdenados, locaisMap, nivelAtual, payload, pronto, secoesEscopo])

  const linhasTerritoriais = useMemo(
    () =>
      filtrarEOrdenarComparativoTerritorial(linhasTerritoriaisBase, {
        query: queryTerritorio,
        sortOption: sortTerritorio,
      }),
    [linhasTerritoriaisBase, queryTerritorio, sortTerritorio],
  )

  const visiveisTerritorio = linhasTerritoriais.slice(0, visibleCount)
  const temMaisTerritorio = visiveisTerritorio.length < linhasTerritoriais.length

  function adicionarCandidato(idx: number) {
    setComparados((prev) => {
      if (prev.includes(idx) || prev.length >= MAX_COMPARADOS) return prev
      const next = [...prev, idx]
      if (next.length >= 2) {
        setFiltrosAbertos(false)
      }
      return next
    })
    setBuscaCandidato('')
    setDrillStack([])
  }

  function removerCandidato(idx: number) {
    setComparados((prev) => {
      const next = prev.filter((p) => p !== idx)
      if (next.length < 2) setFiltrosAbertos(true)
      return next
    })
    setDrillStack([])
  }

  function handleTrocarCargo(novoCargo: string) {
    setCargoSelecionado(novoCargo)
    setComparados([])
    setBuscaCandidato('')
    setFiltrosAbertos(true)
    setDrillStack([])
  }

  function handleTrocarMunicipio(novoCodigo: string) {
    setMunicipioCodigo(novoCodigo)
    setDrillStack([])
    setQueryTerritorio('')
    setVisibleCount(PAGE_SIZE)
  }

  function pushDrill(nivel: TerritorioDrillNivel) {
    const y = window.scrollY
    setDrillStack((prev) => [...prev, { nivel, returnScrollY: y }])
    setQueryTerritorio('')
    setVisibleCount(PAGE_SIZE)
  }

  function popDrill() {
    setDrillStack((prev) => {
      if (prev.length === 0) return prev
      const popped = prev[prev.length - 1]
      const next = prev.slice(0, -1)
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: popped.returnScrollY, behavior: 'auto' })
      })
      return next
    })
    setQueryTerritorio('')
    setVisibleCount(PAGE_SIZE)
  }

  function handleToggleSave() {
    if (!userId || !resumo || !queryId) return
    const nomes = resumo.candidatos.map((c) => nomeCurto(c.candidato.nome)).join(' × ')
    toggleSavedConsultation(userId, {
      id: queryId,
      module: 'comparativos',
      title: nomes,
      context: [
        nomeProprio(cargoAtivo),
        municipioSel ? formatarNomeTerritorio(municipioSel.nome) : 'Todos os municípios',
      ].join(' · '),
      href: shareHref,
    })
  }

  async function handleShare() {
    if (typeof window === 'undefined') return
    const url = `${window.location.origin}${shareHref}`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Comparativo entre candidatos · Cockpit Eleitoral', url })
      } else {
        await navigator.clipboard.writeText(url)
      }
      setShareFeedback(true)
      window.setTimeout(() => setShareFeedback(false), 2000)
    } catch {
      // Usuário cancelou o share nativo
    }
  }

  if (loading) {
    return <ComparativoSkeleton />
  }

  if (erro || !payload) {
    return (
      <div className="mx-auto w-full max-w-[1040px]">
        <ErrorState
          title="Não foi possível carregar o comparativo"
          message={erro || 'Dados indisponíveis no momento.'}
          action={
            <Button variant="secondary" onClick={() => window.location.reload()}>
              Tentar novamente
            </Button>
          }
        />
      </div>
    )
  }

  const tituloTerritorio =
    nivelAtual.tipo === 'municipios'
      ? 'Votação por município'
      : nivelAtual.tipo === 'bairros'
        ? `Votação por bairro · ${formatarNomeTerritorio(nivelAtual.municipioNome)}`
        : nivelAtual.tipo === 'locais'
          ? `Locais de votação${nivelAtual.bairro ? ` · ${formatarNomeTerritorio(nivelAtual.bairro)}` : ''}`
          : `Seções · ${formatarNomeTerritorio(nivelAtual.localNome)}`

  const sortLabelAtual =
    SORT_OPTIONS.find((o) => o.value === sortTerritorio)?.shortLabel ?? 'Maior votação'

  return (
    <>
    <div className="cx-enter mx-auto w-full max-w-[1040px] space-y-3.5 pb-6 md:pb-2">
      {/* Header mobile padrão */}
      <header className="flex items-center justify-between gap-2 md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => (drillStack.length > 0 ? popDrill() : router.back())}
            aria-label="Voltar"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-carbon transition-colors duration-cx-press hover:bg-pure active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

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

        <div className="flex shrink-0 items-center gap-1">
          {userId && pronto ? (
            <button
              type="button"
              onClick={handleToggleSave}
              aria-label={isSaved ? 'Remover dos salvos' : 'Salvar consulta'}
              aria-pressed={isSaved}
              className={[
                'inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-cx-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                isSaved ? 'bg-gold-soft text-gold-text' : 'text-carbon hover:bg-pure',
              ].join(' ')}
            >
              <Bookmark
                className="h-[19px] w-[19px]"
                fill={isSaved ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>
          ) : null}

          {pronto ? (
            <button
              type="button"
              onClick={() => void handleShare()}
              aria-label="Compartilhar comparativo"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-carbon transition-colors duration-cx-press hover:bg-pure focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              {shareFeedback ? (
                <Check className="h-[19px] w-[19px] text-semantic-success" aria-hidden="true" />
              ) : (
                <Share2 className="h-[19px] w-[19px]" aria-hidden="true" />
              )}
            </button>
          ) : null}
        </div>
      </header>

      {/* Título + ações desktop */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[25px] font-bold leading-[1.15] tracking-[-0.03em] text-carbon sm:text-[30px]">
            Comparativo entre candidatos
          </h1>
          <p className="mt-0.5 font-ui text-[14px] text-cx-slate sm:text-[15px]">
            Compare resultados eleitorais no mesmo território.
          </p>
        </div>

        {pronto ? (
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

      {/* Resumo compacto dos filtros quando recolhido */}
      {pronto && !filtrosAbertos ? (
        <Card padding="none" data-demo-target="comparativos-consulta" className="px-4 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-[14px] font-semibold leading-snug text-carbon">
                {nomeProprio(cargoAtivo)} · {anoEleicao}
              </p>
              <p className="mt-0.5 font-ui text-[12.5px] leading-snug text-cx-slate">
                {municipioSel
                  ? formatarNomeTerritorio(municipioSel.nome)
                  : 'Todos os municípios'}{' '}
                · {comparados.length} candidatos
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFiltrosAbertos(true)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-mist bg-cloud px-3.5 font-ui text-[13px] font-semibold text-carbon transition-colors hover:bg-pure focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Alterar
            </button>
          </div>
        </Card>
      ) : null}

      {/* Painel de seleção (exibido inicialmente ou ao clicar em Alterar) */}
      {filtrosAbertos || !pronto ? (
        <Card
          padding="md"
          data-demo-target="comparativos-consulta"
          className="space-y-3.5 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[15.5px] font-bold text-carbon">
              Configurar comparação
            </h2>
            {pronto ? (
              <button
                type="button"
                onClick={() => setFiltrosAbertos(false)}
                className="font-ui text-[13px] font-semibold text-gold-text hover:text-carbon"
              >
                Concluir
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="comp-cargo"
                className="mb-1 block font-ui text-[12px] font-medium text-cx-slate"
              >
                Cargo
              </label>
              <select
                id="comp-cargo"
                value={cargoAtivo}
                onChange={(e) => handleTrocarCargo(e.target.value)}
                className="h-[44px] w-full rounded-cx-input border border-mist bg-pure px-3 font-ui text-[14px] font-medium text-carbon outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
              >
                {cargos.map((c) => (
                  <option key={c} value={c}>
                    {nomeProprio(c)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="comp-eleicao"
                className="mb-1 block font-ui text-[12px] font-medium text-cx-slate"
              >
                Eleição
              </label>
              <input
                id="comp-eleicao"
                type="text"
                readOnly
                value={`Eleição ${anoEleicao}`}
                className="h-[44px] w-full rounded-cx-input border border-mist bg-cloud/70 px-3 font-ui text-[14px] font-medium text-cx-slate outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="comp-municipio"
                className="mb-1 block font-ui text-[12px] font-medium text-cx-slate"
              >
                Território
              </label>
              <select
                id="comp-municipio"
                value={municipioCodigo}
                onChange={(e) => handleTrocarMunicipio(e.target.value)}
                className="h-[44px] w-full rounded-cx-input border border-mist bg-pure px-3 font-ui text-[14px] font-medium text-carbon outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
              >
                <option value="">Todos os municípios ({municipios.length})</option>
                {municipios.map((m) => (
                  <option key={m.codigo} value={m.codigo}>
                    {formatarNomeTerritorio(m.nome)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Candidatos selecionados */}
          <div>
            <p className="mb-1.5 font-ui text-[12px] font-medium text-cx-slate">
              Candidatos selecionados ({comparados.length}/{MAX_COMPARADOS})
            </p>
            {comparados.length === 0 ? (
              <p className="font-ui text-[13px] text-cx-slate">
                Selecione ao menos 2 candidatos abaixo para iniciar a comparação.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {comparados.map((idx, pos) => {
                  const cand = payload.candidatos[idx]
                  if (!cand) return null
                  const cor = CORES_COMPARATIVO[pos % CORES_COMPARATIVO.length]
                  return (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-2 rounded-full border border-mist bg-cloud/70 py-1 pl-1.5 pr-2.5 font-ui text-[13px] font-medium text-carbon"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cor }}
                        aria-hidden="true"
                      />
                      <span className="max-w-[160px] truncate">{nomeProprio(cand.nome)}</span>
                      <button
                        type="button"
                        onClick={() => removerCandidato(idx)}
                        aria-label={`Remover ${nomeProprio(cand.nome)}`}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-cx-slate hover:bg-pure hover:text-carbon"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  )
                })}
              </div>
            )}
          </div>

          {/* Adicionar candidato */}
          {comparados.length < MAX_COMPARADOS ? (
            <div className="space-y-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-slate"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={buscaCandidato}
                  onChange={(e) => setBuscaCandidato(e.target.value)}
                  placeholder="Buscar candidato por nome, partido ou número..."
                  aria-label="Buscar candidato para comparar"
                  className="min-h-[44px] w-full rounded-cx-input border border-mist bg-pure py-2 pl-10 pr-3 font-ui text-[14px] text-carbon placeholder:text-cx-slate outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
                />
              </div>

              <div className="max-h-[200px] divide-y divide-mist/70 overflow-y-auto rounded-[12px] border border-mist bg-pure">
                {disponiveis.slice(0, 20).map(({ c, i }) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => adicionarCandidato(i)}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-cloud/60"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CandidatoAvatar nome={c.nome} sq={c.sq} size="sm" className="h-8 w-8" />
                      <div className="min-w-0">
                        <p className="truncate font-display text-[13.5px] font-semibold text-carbon">
                          {nomeProprio(c.nome)}
                        </p>
                        <p className="truncate font-ui text-[12px] text-cx-slate cx-tabular">
                          {[c.partido, `Nº ${c.numero}`].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-text">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                ))}
                {disponiveis.length === 0 ? (
                  <p className="px-4 py-5 text-center font-ui text-[13px] text-cx-slate">
                    Nenhum candidato encontrado.
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
        </Card>
      ) : null}

      {/* Conteúdo comparativo quando >= 2 candidatos selecionados */}
      {pronto && resumo ? (
        <>
          {/* 3. Comparação geral */}
          <Card padding="none" className="overflow-hidden">
            <ul className="divide-y divide-mist/75">
              {resumo.candidatos.map((item) => {
                // Barra proporcional à soma dos votos dos candidatos comparados (0 votos = barra vazia)
                const pctBarra =
                  item.votos <= 0 ? 0 : Math.min(100, Math.max(0, item.pctGrupo))

                return (
                  <li key={item.index} className="px-4 py-3 sm:px-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="w-6 shrink-0 text-right font-display text-[13px] font-semibold text-cx-slate cx-tabular">
                          {item.posicao != null ? `${item.posicao}º` : '—'}
                        </span>
                        <CandidatoAvatar
                          nome={item.candidato.nome}
                          sq={item.candidato.sq}
                          size="sm"
                          className="h-10 w-10 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: item.cor }}
                              aria-hidden="true"
                            />
                            <p className="truncate font-display text-[15px] font-bold leading-snug text-carbon">
                              {nomeProprio(item.candidato.nome)}
                            </p>
                          </div>
                          <p className="mt-0.5 truncate font-ui text-[12px] text-cx-slate cx-tabular">
                            {[
                              item.candidato.partido,
                              `Nº ${item.candidato.numero}`,
                              item.situacao?.rotulo,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right cx-tabular">
                        <p className="font-display text-[16px] font-bold leading-tight text-carbon">
                          {formatarVotos2026(item.votos)}
                        </p>
                        <p className="font-ui text-[12px] font-medium text-cx-slate">
                          {item.pctNominais !== null
                            ? formatarPct2026(item.pctNominais)
                            : '—'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2 pl-[34px]">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-cloud">
                        {pctBarra > 0 ? (
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pctBarra}%`, backgroundColor: item.cor }}
                          />
                        ) : null}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>

            <div className="border-t border-mist/70 bg-cloud/40 px-4 py-2 font-ui text-[11.5px] leading-snug text-cx-slate cx-tabular sm:px-5">
              {resumo.totalNominaisTerritorio > 0
                ? `Percentuais sobre ${formatarVotos2026(resumo.totalNominaisTerritorio)} votos nominais do cargo · Barras proporcionais à soma dos candidatos comparados (${formatarVotos2026(resumo.totalGrupo)} votos).`
                : 'Sem votos nominais registrados no território selecionado.'}
            </div>
          </Card>

          {/* 4. Resumo comparativo objetivo */}
          <div className="grid grid-cols-2 gap-2.5">
            <Card padding="none" className="px-3.5 py-3 sm:px-4">
              <span className="font-ui text-[11.5px] font-medium text-cx-slate">
                Diferença (1º – 2º)
              </span>
              <p className="mt-1 font-display text-[20px] font-bold leading-tight text-carbon cx-tabular sm:text-[22px]">
                {formatarVotos2026(resumo.diferencaAbsoluta)}
              </p>
              <p className="mt-0.5 font-ui text-[12px] text-cx-slate cx-tabular">
                {resumo.diferencaPP !== null
                  ? `${resumo.diferencaPP.toFixed(2).replace('.', ',')} p.p. de vantagem`
                  : 'votos de diferença'}
              </p>
            </Card>

            <Card padding="none" className="px-3.5 py-3 sm:px-4">
              <span className="font-ui text-[11.5px] font-medium text-cx-slate">
                Participação combinada
              </span>
              <p className="mt-1 font-display text-[20px] font-bold leading-tight text-carbon cx-tabular sm:text-[22px]">
                {resumo.participacaoCombinadaPct !== null
                  ? formatarPct2026(resumo.participacaoCombinadaPct)
                  : '—'}
              </p>
              <p className="mt-0.5 font-ui text-[12px] text-cx-slate cx-tabular">
                {formatarVotos2026(resumo.totalGrupo)} votos somados
              </p>
            </Card>
          </div>

          {/* Liderança por município (quando escopo estadual com múltiplos municípios) */}
          {!municipioSel && resumo.municipiosAvaliados > 1 ? (
            <Card padding="none" className="px-4 py-3 sm:px-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-ui text-[12px] font-semibold text-carbon">
                  Municípios liderados
                </span>
                <span className="font-ui text-[11.5px] text-cx-slate cx-tabular">
                  {resumo.empatesMunicipio > 0
                    ? `${resumo.empatesMunicipio} ${resumo.empatesMunicipio === 1 ? 'empate' : 'empates'}`
                    : `${formatarVotos2026(resumo.municipiosAvaliados)} municípios com votos`}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                {resumo.liderancasMunicipio.map((l) => (
                  <div
                    key={l.index}
                    className="inline-flex items-center gap-1.5 font-ui text-[13px] cx-tabular"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: l.cor }}
                      aria-hidden="true"
                    />
                    <span className="text-cx-slate">{nomeCurto(l.nome)}:</span>
                    <strong className="font-semibold text-carbon">{l.vitorias}</strong>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          {/* 5. Comparação territorial */}
          <section aria-labelledby="comp-territorio-heading" className="space-y-2.5 pt-0.5">
            {/* Breadcrumb do drilldown territorial */}
            {drillStack.length > 0 ? (
              <nav
                aria-label="Navegação territorial do comparativo"
                className="flex flex-wrap items-center gap-1 font-ui text-[12.5px] text-cx-slate"
              >
                <button
                  type="button"
                  onClick={() => setDrillStack([])}
                  className="hover:text-carbon hover:underline"
                >
                  {municipioSel ? formatarNomeTerritorio(municipioSel.nome) : 'Municípios'}
                </button>
                {drillStack.map((entry, idx) => {
                  const isLast = idx === drillStack.length - 1
                  const label =
                    entry.nivel.tipo === 'bairros'
                      ? formatarNomeTerritorio(entry.nivel.municipioNome)
                      : entry.nivel.tipo === 'locais'
                        ? formatarNomeTerritorio(entry.nivel.bairro ?? 'Locais')
                        : entry.nivel.tipo === 'secoes'
                          ? formatarNomeTerritorio(entry.nivel.localNome)
                          : 'Municípios'
                  return (
                    <span key={idx} className="inline-flex items-center gap-1">
                      <ChevronRight className="h-3.5 w-3.5 text-cx-slate/60" aria-hidden="true" />
                      {isLast ? (
                        <span className="max-w-[180px] truncate font-semibold text-carbon">
                          {label}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDrillStack((prev) => prev.slice(0, idx + 1))}
                          className="max-w-[150px] truncate hover:text-carbon hover:underline"
                        >
                          {label}
                        </button>
                      )}
                    </span>
                  )
                })}
              </nav>
            ) : null}

            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h2
                  id="comp-territorio-heading"
                  className="font-display text-[17px] font-bold tracking-[-0.02em] text-carbon"
                >
                  {tituloTerritorio}
                </h2>
                <p className="mt-0.5 font-ui text-[12px] text-cx-slate">
                  Barras proporcionais aos votos entre os candidatos comparados.
                </p>
              </div>
              <span className="shrink-0 font-ui text-[12.5px] font-medium text-cx-slate cx-tabular">
                {formatarVotos2026(linhasTerritoriais.length)}
              </span>
            </div>

            {/* Busca + botão compacto de ordenação */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-cx-slate"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={queryTerritorio}
                  onChange={(e) => {
                    setQueryTerritorio(e.target.value)
                    setVisibleCount(PAGE_SIZE)
                  }}
                  placeholder="Buscar no território..."
                  aria-label="Buscar no território"
                  className="min-h-[44px] w-full rounded-cx-input border border-mist bg-pure py-2 pl-10 pr-9 font-ui text-[14.5px] text-carbon placeholder:text-cx-slate outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
                />
                {queryTerritorio.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQueryTerritorio('')
                      setVisibleCount(PAGE_SIZE)
                    }}
                    aria-label="Limpar busca"
                    className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-cx-slate hover:bg-cloud hover:text-carbon"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => setSortSheetOpen(true)}
                aria-label={`Ordenar: ${sortLabelAtual}`}
                title={`Ordenar por: ${sortLabelAtual}`}
                className={[
                  'relative inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-cx-input border bg-pure transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold sm:w-auto sm:gap-2 sm:px-3.5',
                  sortTerritorio !== 'total-desc'
                    ? 'border-gold/60 text-gold-text'
                    : 'border-mist text-carbon hover:border-cx-slate/40',
                ].join(' ')}
              >
                <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
                <span className="hidden font-ui text-[13px] font-semibold sm:inline">
                  {sortLabelAtual}
                </span>
              </button>
            </div>

            {/* Lista agrupada em superfície branca única */}
            <Card padding="none" className="overflow-hidden">
              {visiveisTerritorio.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <MapPin className="mx-auto mb-2 h-5 w-5 text-cx-slate" aria-hidden="true" />
                  <p className="font-ui text-[14px] font-medium text-carbon">
                    Nenhum registro encontrado para esta busca.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-mist/75">
                  {visiveisTerritorio.map((linha) => {
                    const podeAprofundar = nivelAtual.tipo !== 'secoes'
                    const onClickLinha = () => {
                      if (nivelAtual.tipo === 'municipios') {
                        pushDrill({
                          tipo: 'bairros',
                          municipioCodigo: linha.key,
                          municipioNome: linha.titulo,
                        })
                      } else if (nivelAtual.tipo === 'bairros') {
                        pushDrill({
                          tipo: 'locais',
                          municipioCodigo: nivelAtual.municipioCodigo,
                          municipioNome: nivelAtual.municipioNome,
                          bairro: linha.bairro ?? null,
                        })
                      } else if (nivelAtual.tipo === 'locais' && linha.localKey) {
                        pushDrill({
                          tipo: 'secoes',
                          municipioCodigo: nivelAtual.municipioCodigo,
                          municipioNome: nivelAtual.municipioNome,
                          bairro: linha.bairro ?? nivelAtual.bairro,
                          localKey: linha.localKey,
                          localNome: linha.titulo,
                        })
                      }
                    }

                    const inner = (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-display text-[14.5px] font-semibold leading-snug text-carbon">
                              {nivelAtual.tipo === 'secoes'
                                ? linha.titulo
                                : formatarNomeTerritorio(linha.titulo)}
                            </p>
                            {linha.subtitulo ? (
                              <p className="mt-0.5 truncate font-ui text-[12px] text-cx-slate">
                                {formatarNomeTerritorio(linha.subtitulo)}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="font-ui text-[12px] font-semibold text-cx-slate cx-tabular">
                              {linha.empate
                                ? 'Empate'
                                : linha.totalGrupo > 0
                                  ? `Dif. ${formatarVotos2026(linha.diferencaTop2)}`
                                  : 'Sem votos'}
                            </span>
                            {podeAprofundar ? (
                              <ChevronRight
                                className="h-4 w-4 text-cx-slate/65 transition-transform duration-cx-micro group-hover:translate-x-0.5 group-hover:text-carbon"
                                aria-hidden="true"
                              />
                            ) : null}
                          </div>
                        </div>

                        {/* Valores por candidato (com cor + nome curto + votos — nunca só cor) */}
                        <div className="flex flex-wrap gap-x-3.5 gap-y-1 font-ui text-[12px] cx-tabular">
                          {resumo.candidatos.map((cand, idx) => (
                            <span key={cand.index} className="inline-flex items-center gap-1.5">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: cand.cor }}
                                aria-hidden="true"
                              />
                              <span className="text-cx-slate">
                                {nomeCurto(cand.candidato.nome)}:
                              </span>
                              <strong className="font-semibold text-carbon">
                                {formatarVotos2026(linha.votosPorCandidato[idx] ?? 0)}
                              </strong>
                            </span>
                          ))}
                        </div>

                        {/* Barra comparativa segmentada */}
                        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-cloud">
                          {linha.totalGrupo > 0
                            ? resumo.candidatos.map((cand, idx) => {
                                const v = linha.votosPorCandidato[idx] ?? 0
                                if (v <= 0) return null
                                const w = (v / linha.totalGrupo) * 100
                                return (
                                  <div
                                    key={cand.index}
                                    className="h-full"
                                    style={{
                                      width: `${w}%`,
                                      backgroundColor: cand.cor,
                                    }}
                                  />
                                )
                              })
                            : null}
                        </div>
                      </>
                    )

                    return (
                      <li key={linha.key}>
                        {podeAprofundar ? (
                          <button
                            type="button"
                            onClick={onClickLinha}
                            className="group flex w-full flex-col gap-1.5 px-4 py-3 text-left transition-colors duration-cx-press hover:bg-cloud/60 active:bg-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold sm:px-5"
                          >
                            {inner}
                          </button>
                        ) : (
                          <div className="flex flex-col gap-1.5 px-4 py-3 sm:px-5">{inner}</div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}

              {visiveisTerritorio.length > 0 ? (
                <div className="border-t border-mist/80 bg-pure px-4 py-3 sm:px-5">
                  <div className="flex flex-col items-center gap-2.5 sm:flex-row sm:justify-between">
                    <p className="font-ui text-[12.5px] text-cx-slate cx-tabular">
                      Exibindo {formatarVotos2026(visiveisTerritorio.length)} de{' '}
                      {formatarVotos2026(linhasTerritoriais.length)}
                    </p>
                    {temMaisTerritorio ? (
                      <Button
                        variant="secondary"
                        onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                        rightIcon={<ChevronDown className="h-4 w-4" aria-hidden="true" />}
                        className="w-full sm:w-auto"
                      >
                        Carregar mais
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </Card>
          </section>
        </>
      ) : (
        <Card padding="lg" className="text-center">
          <Users className="mx-auto mb-2.5 h-6 w-6 text-cx-slate" aria-hidden="true" />
          <p className="font-display text-[15px] font-semibold text-carbon">
            Escolha ao menos 2 candidatos
          </p>
          <p className="mt-1 font-ui text-[13.5px] text-cx-slate">
            Selecione os candidatos acima para comparar votos, diferenças e desempenho territorial.
          </p>
        </Card>
      )}

      {/* Bottom Sheet de Ordenação */}
      </div>
      {sortSheetOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="comp-sort-sheet-title"
          className="fixed inset-0 z-[60] flex items-end justify-center bg-carbon/50 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSortSheetOpen(false)
          }}
        >
          <div
            className="cx-enter w-full max-w-[440px] rounded-t-[24px] bg-pure p-5 shadow-[0_-12px_36px_rgba(24,25,27,0.25)] sm:rounded-[20px]"
            style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
          >
            <div className="mb-3 flex justify-center sm:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-mist" />
            </div>

            <div className="mb-3 flex items-center justify-between gap-2">
              <h3
                id="comp-sort-sheet-title"
                className="font-display text-[17px] font-bold text-carbon"
              >
                Ordenar território
              </h3>
              <button
                type="button"
                onClick={() => setSortSheetOpen(false)}
                aria-label="Fechar opções de ordenação"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-cx-slate hover:bg-cloud hover:text-carbon"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ul role="listbox" aria-label="Opções de ordenação" className="space-y-1">
              {SORT_OPTIONS.map((option) => {
                const active = sortTerritorio === option.value
                return (
                  <li key={option.value}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        setSortTerritorio(option.value)
                        setVisibleCount(PAGE_SIZE)
                        setSortSheetOpen(false)
                      }}
                      className={[
                        'flex min-h-[48px] w-full items-center justify-between rounded-[12px] px-3.5 py-2.5 text-left font-ui text-[14.5px] transition-colors',
                        active
                          ? 'bg-gold-soft font-semibold text-gold-text'
                          : 'font-medium text-carbon hover:bg-cloud',
                      ].join(' ')}
                    >
                      <span>{option.label}</span>
                      {active ? (
                        <Check className="h-4 w-4 text-gold-text" aria-hidden="true" />
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      ) : null}
    </>
  )
}
