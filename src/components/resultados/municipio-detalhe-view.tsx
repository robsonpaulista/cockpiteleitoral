'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Bookmark,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  MapPin,
  Search,
  Share2,
  SlidersHorizontal,
  Vote,
  X,
} from 'lucide-react'
import { CandidatoAvatar } from '@/components/candidato-avatar'
import { Button, Card, Skeleton } from '@/components/ui'
import { nomeProprio } from '@/lib/comparativo-ui'
import {
  filtrarEOrdenarDetalhe,
  resumirBairrosMunicipio,
  resumirLocaisMunicipio,
  resumirSecoesMunicipio,
  type DetalheFilterMode,
  type DetalheSortOption,
  type DetalheTab,
} from '@/lib/detalhe-municipio'
import {
  formatarPct2026,
  formatarVotos2026,
  type ResultadoSecao2026Local,
  type ResultadoSecao2026Secao,
} from '@/lib/resultado-secao-2026'
import { formatarNomeTerritorio } from '@/lib/resultados-format'

const PAGE_SIZE = 40

const FILTER_MODES: ReadonlyArray<{ value: DetalheFilterMode; label: string }> = [
  { value: 'com-votos', label: 'Com votos' },
  { value: 'todos', label: 'Todos' },
  { value: 'sem-votos', label: 'Sem votos' },
]

export interface MunicipioDetalheState {
  tab: DetalheTab
  query: string
  filterMode: DetalheFilterMode
  sortOption: DetalheSortOption
  bairroFiltro: string | null
  localFiltroKey: string | null
  visibleCount: number
}

export const INITIAL_MUNICIPIO_DETALHE_STATE: MunicipioDetalheState = {
  tab: 'bairros',
  query: '',
  filterMode: 'com-votos',
  sortOption: 'votos-desc',
  bairroFiltro: null,
  localFiltroKey: null,
  visibleCount: PAGE_SIZE,
}

interface MunicipioDetalheViewProps {
  candidato: {
    nome: string
    numero: string
    partido?: string
    cargo: string
    sq?: string
  }
  anoEleicao: string
  municipio: {
    codigo: string
    nome: string
    votos: number
    pctTotal: number
    secoes: number
    secoesComVoto: number
  }
  secoesMunicipio: ReadonlyArray<ResultadoSecao2026Secao>
  locaisMap: Map<number, ResultadoSecao2026Local>
  state: MunicipioDetalheState
  onStateChange: (next: MunicipioDetalheState) => void
  canSave: boolean
  isSaved: boolean
  shareFeedback: boolean
  backLabel: string
  onBack: () => void
  onToggleSave: () => void
  onShare: () => void
  onAbrirBairro: (bairro: string) => void
  onAbrirLocal: (localKey: string, bairro: string | null) => void
  onAbrirSecao: (zona: number, secao: number, localKey: string, bairro: string | null) => void
}

function CompactDarkBackdrop() {
  const waves = Array.from({ length: 8 }, (_, idx) => {
    const u = idx / 7
    const y0 = 108 - u * 34
    const y1 = 76 + Math.sin(u * Math.PI) * 14 - u * 18
    const y2 = 30 - u * 22
    const crest = Math.sin(u * Math.PI)
    return {
      d: `M 210 ${y0.toFixed(1)} C 285 ${y1.toFixed(1)}, 350 ${y1.toFixed(1)}, 440 ${y2.toFixed(1)}`,
      opacity: Number((0.12 + crest * 0.34).toFixed(3)),
    }
  })

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 440 120"
      fill="none"
      preserveAspectRatio="xMaxYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="cx-md-scrim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#18191B" stopOpacity="1" />
          <stop offset="52%" stopColor="#18191B" stopOpacity="0.92" />
          <stop offset="82%" stopColor="#18191B" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0.08" />
        </linearGradient>
        <radialGradient id="cx-md-glow" cx="88%" cy="40%" r="40%">
          <stop offset="0%" stopColor="#F2B900" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="440" height="120" fill="url(#cx-md-glow)" />
      {waves.map((w, idx) => (
        <path
          key={idx}
          d={w.d}
          stroke="#F2B900"
          strokeWidth="1"
          strokeLinecap="round"
          strokeDasharray="0.9 3.8"
          strokeOpacity={w.opacity}
        />
      ))}
      <rect width="440" height="120" fill="url(#cx-md-scrim)" />
    </svg>
  )
}

export function MunicipioDetalheSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1040px] space-y-3 pb-6">
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-4 w-64" />
      </div>
      <Skeleton className="h-[108px] w-full rounded-[18px]" />
      <div className="grid grid-cols-2 gap-2.5">
        <Skeleton className="h-[88px] rounded-[16px]" />
        <Skeleton className="h-[88px] rounded-[16px]" />
      </div>
      <Skeleton className="h-[46px] w-full rounded-[12px]" />
      <Skeleton className="h-[320px] w-full rounded-[16px]" />
    </div>
  )
}

export function MunicipioDetalheView({
  candidato,
  anoEleicao,
  municipio,
  secoesMunicipio,
  locaisMap,
  state,
  onStateChange,
  canSave,
  isSaved,
  shareFeedback,
  backLabel,
  onBack,
  onToggleSave,
  onShare,
  onAbrirBairro,
  onAbrirLocal,
  onAbrirSecao,
}: MunicipioDetalheViewProps) {
  const [sortSheetOpen, setSortSheetOpen] = useState<boolean>(false)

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

  // Agregações reais a partir das seções do município
  const bairrosBase = useMemo(
    () => resumirBairrosMunicipio(secoesMunicipio, locaisMap, municipio.votos),
    [locaisMap, municipio.votos, secoesMunicipio],
  )

  const locaisTodosBase = useMemo(
    () => resumirLocaisMunicipio(secoesMunicipio, locaisMap, municipio.votos, null),
    [locaisMap, municipio.votos, secoesMunicipio],
  )

  const locaisFiltradosContexto = useMemo(
    () =>
      state.bairroFiltro
        ? resumirLocaisMunicipio(
            secoesMunicipio,
            locaisMap,
            municipio.votos,
            state.bairroFiltro,
          )
        : locaisTodosBase,
    [locaisMap, locaisTodosBase, municipio.votos, secoesMunicipio, state.bairroFiltro],
  )

  const secoesTodasBase = useMemo(
    () => resumirSecoesMunicipio(secoesMunicipio, locaisMap, municipio.votos),
    [locaisMap, municipio.votos, secoesMunicipio],
  )

  const secoesFiltradasContexto = useMemo(
    () =>
      state.bairroFiltro || state.localFiltroKey
        ? resumirSecoesMunicipio(secoesMunicipio, locaisMap, municipio.votos, {
            bairro: state.bairroFiltro,
            localKey: state.localFiltroKey,
          })
        : secoesTodasBase,
    [
      locaisMap,
      municipio.votos,
      secoesMunicipio,
      secoesTodasBase,
      state.bairroFiltro,
      state.localFiltroKey,
    ],
  )

  const localSelecionadoObj = useMemo(
    () =>
      state.localFiltroKey
        ? locaisTodosBase.find((l) => l.key === state.localFiltroKey) ?? null
        : null,
    [locaisTodosBase, state.localFiltroKey],
  )

  // Listas filtradas + ordenadas conforme a aba ativa
  const bairrosVisiveisLista = useMemo(
    () =>
      filtrarEOrdenarDetalhe(bairrosBase, {
        filterMode: state.filterMode,
        sortOption: state.sortOption,
        query: state.query,
        getSearchText: (b) => b.nome,
        compareNaturalOrder: (a, b) =>
          a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }),
      }),
    [bairrosBase, state.filterMode, state.query, state.sortOption],
  )

  const locaisVisiveisLista = useMemo(
    () =>
      filtrarEOrdenarDetalhe(locaisFiltradosContexto, {
        filterMode: state.filterMode,
        sortOption: state.sortOption,
        query: state.query,
        getSearchText: (l) => `${l.nome} ${l.bairro} ${l.endereco} zona ${l.zona}`,
        compareNaturalOrder: (a, b) =>
          a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }) ||
          a.zona - b.zona,
      }),
    [locaisFiltradosContexto, state.filterMode, state.query, state.sortOption],
  )

  const secoesVisiveisLista = useMemo(
    () =>
      filtrarEOrdenarDetalhe(secoesFiltradasContexto, {
        filterMode: state.filterMode,
        sortOption: state.sortOption,
        query: state.query,
        getSearchText: (s) =>
          `secao ${s.secao} zona ${s.zona} ${s.localNome} ${s.bairro}`,
        compareNaturalOrder: (a, b) => a.zona - b.zona || a.secao - b.secao,
      }),
    [secoesFiltradasContexto, state.filterMode, state.query, state.sortOption],
  )

  const coberturaSecoesPct =
    municipio.secoes > 0 ? (municipio.secoesComVoto / municipio.secoes) * 100 : null

  const nomeMunicipioFormatado = formatarNomeTerritorio(municipio.nome)
  const metaLinha = [
    candidato.partido,
    `Nº ${candidato.numero}`,
    nomeProprio(candidato.cargo),
    `Eleição ${anoEleicao}`,
  ]
    .filter(Boolean)
    .join(' · ')

  const sortOptions: ReadonlyArray<{
    value: DetalheSortOption
    label: string
    shortLabel: string
  }> = [
    { value: 'votos-desc', label: 'Maior votação', shortLabel: 'Maior votação' },
    { value: 'votos-asc', label: 'Menor votação', shortLabel: 'Menor votação' },
    {
      value: 'ordem',
      label:
        state.tab === 'secoes'
          ? 'Ordem numérica (Zona / Seção)'
          : 'Ordem alfabética (A–Z)',
      shortLabel: state.tab === 'secoes' ? 'Numérica' : 'A–Z',
    },
  ]

  const sortLabelAtual =
    sortOptions.find((o) => o.value === state.sortOption)?.shortLabel ?? 'Maior votação'

  const totalListaAtual =
    state.tab === 'bairros'
      ? bairrosVisiveisLista.length
      : state.tab === 'locais'
        ? locaisVisiveisLista.length
        : secoesVisiveisLista.length

  const visiveisCount = Math.min(state.visibleCount, totalListaAtual)
  const temMais = visiveisCount < totalListaAtual

  const placeholderBusca =
    state.tab === 'bairros'
      ? 'Buscar bairro...'
      : state.tab === 'locais'
        ? 'Buscar local de votação...'
        : 'Buscar seção, zona ou local...'

  const tituloSecaoLista =
    state.tab === 'bairros'
      ? 'Votação por bairro'
      : state.tab === 'locais'
        ? 'Votação por local'
        : 'Votação por seção'

  const semDadosMunicipio = secoesMunicipio.length === 0

  function trocarAba(nextTab: DetalheTab) {
    onStateChange({
      ...state,
      tab: nextTab,
      query: '',
      // Ao voltar para Bairros, limpa filtros de níveis inferiores
      bairroFiltro: nextTab === 'bairros' ? null : state.bairroFiltro,
      localFiltroKey: nextTab !== 'secoes' ? null : state.localFiltroKey,
      visibleCount: PAGE_SIZE,
    })
  }

  function selecionarBairro(nomeBairro: string) {
    onAbrirBairro(nomeBairro)
  }

  function selecionarLocal(localKey: string, bairroDoLocal: string) {
    onAbrirLocal(localKey, bairroDoLocal)
  }

  return (
    <>
    <div className="cx-enter mx-auto w-full max-w-[1040px] space-y-3 pb-6 md:pb-2">
      {/* Header mobile padrão */}
      <header className="flex items-center justify-between gap-2 md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label={backLabel}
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
          {canSave ? (
            <button
              type="button"
              onClick={onToggleSave}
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

          <button
            type="button"
            onClick={onShare}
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
      </header>

      {/* Título dinâmico do município + Voltar/Ações no desktop */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-1 hidden items-center gap-1.5 font-ui text-[13px] font-medium text-cx-slate transition-colors hover:text-carbon md:inline-flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {backLabel}
          </button>
          <h1 className="font-display text-[25px] font-bold leading-[1.15] tracking-[-0.03em] text-carbon sm:text-[30px]">
            {nomeMunicipioFormatado}
          </h1>
          <p className="mt-0.5 font-ui text-[14px] text-cx-slate sm:text-[15px]">
            Detalhamento da votação no município.
          </p>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {canSave ? (
            <Button
              variant="secondary"
              onClick={onToggleSave}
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
            onClick={onShare}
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
      </div>

      {/* Card principal escuro — foco no total municipal em destaque */}
      <section
        aria-label={`Votação de ${nomeProprio(candidato.nome)} em ${nomeMunicipioFormatado}`}
        className="relative overflow-hidden rounded-[18px] bg-carbon p-4 text-pure shadow-[0_10px_28px_-14px_rgba(24,25,27,0.45)] sm:px-5 sm:py-4"
      >
        <CompactDarkBackdrop />

        <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <CandidatoAvatar
              nome={candidato.nome}
              sq={candidato.sq}
              size="md"
              className="shrink-0 ring-1 ring-white/15"
            />
            <div className="min-w-0">
              <p className="font-display text-[17px] font-bold leading-snug text-pure">
                {nomeProprio(candidato.nome)}
              </p>
              <p className="mt-0.5 font-ui text-[12.5px] leading-snug text-cx-dark-muted cx-tabular">
                {metaLinha}
              </p>
            </div>
          </div>

          <div className="flex items-baseline justify-between border-t border-white/[0.08] pt-2.5 sm:block sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 sm:text-right">
            <p className="font-display text-[26px] font-bold leading-none text-gold cx-tabular sm:text-[28px]">
              {semDadosMunicipio ? '—' : formatarVotos2026(municipio.votos)}
            </p>
            <p className="mt-1 font-ui text-[11.5px] text-cx-dark-muted">
              votos no município
            </p>
          </div>
        </div>
      </section>

      {/* Somente dois indicadores complementares compactos lado a lado */}
      <div className="grid grid-cols-2 gap-2.5">
        <Card padding="none" className="px-3.5 py-3 sm:px-4">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex h-[12px] items-end gap-[2px]" aria-hidden="true">
              <span className="h-[5px] w-[2.5px] rounded-[1px] bg-gold" />
              <span className="h-[8px] w-[2.5px] rounded-[1px] bg-gold" />
              <span className="h-[12px] w-[2.5px] rounded-[1px] bg-gold" />
            </span>
            <span className="font-ui text-[11.5px] font-medium text-cx-slate">
              Participação na votação
            </span>
          </div>
          <p className="mt-1.5 font-display text-[20px] font-bold leading-tight text-carbon cx-tabular sm:text-[22px]">
            {semDadosMunicipio ? '—' : formatarPct2026(municipio.pctTotal)}
          </p>
          <p className="mt-0.5 font-ui text-[12px] leading-snug text-cx-slate">
            do total de votos do candidato
          </p>
        </Card>

        <Card padding="none" className="px-3.5 py-3 sm:px-4">
          <div className="flex items-center gap-1.5">
            <Vote className="h-3.5 w-3.5 text-gold-text" aria-hidden="true" />
            <span className="font-ui text-[11.5px] font-medium text-cx-slate">
              Cobertura das seções
            </span>
          </div>
          <p className="mt-1.5 font-display text-[20px] font-bold leading-tight text-carbon cx-tabular sm:text-[22px]">
            {semDadosMunicipio ? (
              '—'
            ) : (
              <>
                {formatarVotos2026(municipio.secoesComVoto)}
                <span className="font-ui text-[13px] font-normal text-cx-slate">
                  /{formatarVotos2026(municipio.secoes)}
                </span>
              </>
            )}
          </p>
          <p className="mt-0.5 font-ui text-[12px] leading-snug text-cx-slate cx-tabular">
            {coberturaSecoesPct !== null
              ? `${formatarPct2026(coberturaSecoesPct)} das seções com votos`
              : 'sem dados de seções'}
          </p>
        </Card>
      </div>

      {/* Navegação interna: Bairros | Locais de votação | Seções */}
      <div
        role="tablist"
        aria-label="Nível de detalhamento no município"
        className="grid grid-cols-3 rounded-[12px] border border-mist bg-pure p-1"
      >
        {(
          [
            {
              id: 'bairros' as const,
              labelMobile: `Bairros (${bairrosBase.length})`,
              labelDesktop: `Bairros (${bairrosBase.length})`,
            },
            {
              id: 'locais' as const,
              labelMobile: `Locais (${locaisTodosBase.length})`,
              labelDesktop: `Locais de votação (${locaisTodosBase.length})`,
            },
            {
              id: 'secoes' as const,
              labelMobile: `Seções (${secoesTodasBase.length})`,
              labelDesktop: `Seções (${secoesTodasBase.length})`,
            },
          ] as const
        ).map((tab) => {
          const active = state.tab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => trocarAba(tab.id)}
              className={[
                'min-h-[38px] rounded-[9px] px-2 font-ui text-[12.5px] transition-colors duration-cx-press cx-tabular sm:px-3 sm:text-[13px]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                active
                  ? 'bg-carbon font-semibold text-pure'
                  : 'font-medium text-cx-slate hover:text-carbon',
              ].join(' ')}
            >
              <span className="sm:hidden">{tab.labelMobile}</span>
              <span className="hidden sm:inline">{tab.labelDesktop}</span>
            </button>
          )
        })}
      </div>

      {/* Breadcrumb hierárquico discreto quando filtrado por Bairro ou Local */}
      {state.bairroFiltro || localSelecionadoObj ? (
        <div className="flex flex-wrap items-center gap-1.5 px-0.5 font-ui text-[12.5px]">
          {state.bairroFiltro ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-mist bg-pure px-2.5 py-1 text-carbon">
              <MapPin className="h-3.5 w-3.5 text-gold-text" aria-hidden="true" />
              <span>{formatarNomeTerritorio(state.bairroFiltro)}</span>
              <button
                type="button"
                onClick={() =>
                  onStateChange({
                    ...state,
                    bairroFiltro: null,
                    localFiltroKey: null,
                    visibleCount: PAGE_SIZE,
                  })
                }
                aria-label="Remover filtro de bairro"
                className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full text-cx-slate hover:bg-cloud hover:text-carbon"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ) : null}

          {localSelecionadoObj ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-mist bg-pure px-2.5 py-1 text-carbon">
              <Building2 className="h-3.5 w-3.5 text-gold-text" aria-hidden="true" />
              <span className="max-w-[220px] truncate">
                {formatarNomeTerritorio(localSelecionadoObj.nome)}
              </span>
              <button
                type="button"
                onClick={() =>
                  onStateChange({
                    ...state,
                    localFiltroKey: null,
                    visibleCount: PAGE_SIZE,
                  })
                }
                aria-label="Remover filtro de local de votação"
                className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full text-cx-slate hover:bg-cloud hover:text-carbon"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Seção da listagem */}
      <section aria-labelledby="detalhe-municipio-lista-heading" className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="detalhe-municipio-lista-heading"
            className="font-display text-[17px] font-bold tracking-[-0.02em] text-carbon"
          >
            {tituloSecaoLista}
          </h2>
          <span className="font-ui text-[13px] font-medium text-cx-slate cx-tabular">
            {formatarVotos2026(totalListaAtual)}{' '}
            {totalListaAtual === 1 ? 'registro' : 'registros'}
          </span>
        </div>

        {/* Busca contextual + botão compacto de ordenação na mesma linha */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-cx-slate"
              aria-hidden="true"
            />
            <input
              type="search"
              value={state.query}
              onChange={(e) =>
                onStateChange({
                  ...state,
                  query: e.target.value,
                  visibleCount: PAGE_SIZE,
                })
              }
              placeholder={placeholderBusca}
              aria-label={placeholderBusca}
              className="min-h-[44px] w-full rounded-cx-input border border-mist bg-pure py-2 pl-10 pr-9 font-ui text-[14.5px] text-carbon placeholder:text-cx-slate outline-none transition-[border-color,box-shadow] duration-cx-micro focus:border-gold focus:ring-2 focus:ring-gold/20"
            />
            {state.query.length > 0 ? (
              <button
                type="button"
                onClick={() =>
                  onStateChange({ ...state, query: '', visibleCount: PAGE_SIZE })
                }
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
              'relative inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-cx-input border bg-pure transition-colors duration-cx-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold sm:w-auto sm:gap-2 sm:px-3.5',
              state.sortOption !== 'votos-desc'
                ? 'border-gold/60 text-gold-text'
                : 'border-mist text-carbon hover:border-cx-slate/40',
            ].join(' ')}
          >
            <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
            <span className="hidden font-ui text-[13px] font-semibold sm:inline">
              {sortLabelAtual}
            </span>
            {state.sortOption !== 'votos-desc' ? (
              <span
                aria-hidden="true"
                className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-gold sm:hidden"
              />
            ) : null}
          </button>
        </div>

        {/* Filtro compacto: Com votos | Todos | Sem votos */}
        <div
          role="group"
          aria-label="Filtrar registros por presença de votos"
          className="inline-grid w-full grid-cols-3 rounded-[12px] border border-mist bg-pure p-1 sm:w-auto"
        >
          {FILTER_MODES.map((mode) => {
            const active = state.filterMode === mode.value
            return (
              <button
                key={mode.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onStateChange({
                    ...state,
                    filterMode: mode.value,
                    visibleCount: PAGE_SIZE,
                  })
                }
                className={[
                  'min-h-[36px] rounded-[9px] px-3 font-ui text-[12.5px] transition-colors duration-cx-press',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                  active
                    ? 'bg-carbon font-semibold text-pure'
                    : 'font-medium text-cx-slate hover:text-carbon',
                ].join(' ')}
              >
                {mode.label}
              </button>
            )
          })}
        </div>

        {/* Superfície branca única agrupada com divisores discretos */}
        <Card padding="none" className="overflow-hidden">
          {semDadosMunicipio ? (
            <div className="px-5 py-10 text-center">
              <p className="font-ui text-[14.5px] font-medium text-carbon">
                Não há dados de seções disponíveis para este município na base consultada.
              </p>
            </div>
          ) : totalListaAtual === 0 ? (
            <div className="px-5 py-10 text-center">
              <MapPin className="mx-auto mb-2 h-5 w-5 text-cx-slate" aria-hidden="true" />
              <p className="font-ui text-[14px] font-medium text-carbon">
                {state.query.trim()
                  ? `Nenhum resultado encontrado para "${state.query.trim()}".`
                  : state.filterMode === 'com-votos'
                    ? 'Nenhum registro com votos neste filtro.'
                    : 'Nenhum registro sem votos encontrado.'}
              </p>
              {state.query.trim() || state.filterMode !== 'todos' ? (
                <button
                  type="button"
                  onClick={() =>
                    onStateChange({
                      ...state,
                      query: '',
                      filterMode: 'todos',
                      visibleCount: PAGE_SIZE,
                    })
                  }
                  className="mt-3 inline-flex min-h-[40px] items-center rounded-full border border-mist bg-cloud px-4 font-ui text-[13px] font-semibold text-carbon hover:bg-pure"
                >
                  Mostrar todos os registros
                </button>
              ) : null}
            </div>
          ) : (
            <ul className="divide-y divide-mist/75">
              {state.tab === 'bairros'
                ? bairrosVisiveisLista.slice(0, state.visibleCount).map((b) => {
                    const pctWidth =
                      b.votos <= 0 ? 0 : Math.min(100, Math.max(0, b.pctMunicipio))
                    return (
                      <li key={b.key}>
                        <button
                          type="button"
                          onClick={() => selecionarBairro(b.nome)}
                          className="group flex w-full flex-col gap-1.5 px-4 py-2.5 text-left transition-colors duration-cx-press hover:bg-cloud/60 active:bg-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold sm:px-5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-start gap-2.5">
                              <span className="w-8 shrink-0 pt-[2px] text-right font-display text-[13px] font-semibold text-cx-slate cx-tabular">
                                {b.posicaoOriginal != null ? `${b.posicaoOriginal}º` : '—'}
                              </span>
                              <div className="min-w-0">
                                <p className="font-display text-[15px] font-semibold leading-snug text-carbon">
                                  {formatarNomeTerritorio(b.nome)}
                                </p>
                                <p className="mt-0.5 font-ui text-[12.5px] text-cx-slate cx-tabular">
                                  {formatarPct2026(b.pctMunicipio)} do município ·{' '}
                                  <span
                                    title={`${formatarVotos2026(b.secoesComVoto)} de ${formatarVotos2026(b.secoes)} seções com votos`}
                                  >
                                    {formatarVotos2026(b.secoesComVoto)}/
                                    {formatarVotos2026(b.secoes)} seções
                                  </span>
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                              <div className="text-right cx-tabular">
                                <p className="font-display text-[15px] font-bold leading-tight text-carbon">
                                  {formatarVotos2026(b.votos)}
                                </p>
                                <p className="font-ui text-[11px] text-cx-slate">
                                  {b.votos === 1 ? 'voto' : 'votos'}
                                </p>
                              </div>
                              <ChevronRight
                                className="h-4 w-4 text-cx-slate/65 transition-transform duration-cx-micro group-hover:translate-x-0.5 group-hover:text-carbon"
                                aria-hidden="true"
                              />
                            </div>
                          </div>

                          <div className="pl-[42px]">
                            <div className="h-1 w-full overflow-hidden rounded-full bg-cloud">
                              {pctWidth > 0 ? (
                                <div
                                  className="h-full rounded-full bg-gold"
                                  style={{ width: `${pctWidth}%` }}
                                />
                              ) : null}
                            </div>
                          </div>
                        </button>
                      </li>
                    )
                  })
                : state.tab === 'locais'
                  ? locaisVisiveisLista.slice(0, state.visibleCount).map((l) => {
                      const pctWidth =
                        l.votos <= 0 ? 0 : Math.min(100, Math.max(0, l.pctMunicipio))
                      return (
                        <li key={l.key}>
                          <button
                            type="button"
                            onClick={() => selecionarLocal(l.key, l.bairro)}
                            className="group flex w-full flex-col gap-1.5 px-4 py-2.5 text-left transition-colors duration-cx-press hover:bg-cloud/60 active:bg-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold sm:px-5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-start gap-2.5">
                                <span className="w-8 shrink-0 pt-[2px] text-right font-display text-[13px] font-semibold text-cx-slate cx-tabular">
                                  {l.posicaoOriginal != null ? `${l.posicaoOriginal}º` : '—'}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-display text-[14.5px] font-semibold leading-snug text-carbon">
                                    {formatarNomeTerritorio(l.nome)}
                                  </p>
                                  <p className="mt-0.5 font-ui text-[12px] text-cx-slate cx-tabular">
                                    {formatarPct2026(l.pctMunicipio)} ·{' '}
                                    {formatarNomeTerritorio(l.bairro)} ·{' '}
                                    <span
                                      title={`${formatarVotos2026(l.secoesComVoto)} de ${formatarVotos2026(l.secoes)} seções com votos`}
                                    >
                                      {formatarVotos2026(l.secoesComVoto)}/
                                      {formatarVotos2026(l.secoes)} seções
                                    </span>
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                                <div className="text-right cx-tabular">
                                  <p className="font-display text-[15px] font-bold leading-tight text-carbon">
                                    {formatarVotos2026(l.votos)}
                                  </p>
                                  <p className="font-ui text-[11px] text-cx-slate">
                                    {l.votos === 1 ? 'voto' : 'votos'}
                                  </p>
                                </div>
                                <ChevronRight
                                  className="h-4 w-4 text-cx-slate/65 transition-transform duration-cx-micro group-hover:translate-x-0.5 group-hover:text-carbon"
                                  aria-hidden="true"
                                />
                              </div>
                            </div>

                            <div className="pl-[42px]">
                              <div className="h-1 w-full overflow-hidden rounded-full bg-cloud">
                                {pctWidth > 0 ? (
                                  <div
                                    className="h-full rounded-full bg-gold"
                                    style={{ width: `${pctWidth}%` }}
                                  />
                                ) : null}
                              </div>
                            </div>
                          </button>
                        </li>
                      )
                    })
                  : secoesVisiveisLista.slice(0, state.visibleCount).map((s) => {
                      const pctWidth =
                        s.votos <= 0 ? 0 : Math.min(100, Math.max(0, s.pctMunicipio))
                      return (
                        <li key={s.key}>
                          <button
                            type="button"
                            onClick={() => onAbrirSecao(s.zona, s.secao, s.localKey, s.bairro)}
                            className="group flex w-full flex-col gap-1.5 px-4 py-2.5 text-left transition-colors duration-cx-press hover:bg-cloud/60 active:bg-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold sm:px-5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-start gap-2.5">
                                <span className="w-8 shrink-0 pt-[2px] text-right font-display text-[13px] font-semibold text-cx-slate cx-tabular">
                                  {s.posicaoOriginal != null ? `${s.posicaoOriginal}º` : '—'}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-display text-[14.5px] font-semibold leading-snug text-carbon cx-tabular">
                                    Seção {String(s.secao).padStart(4, '0')}
                                    <span className="ml-1.5 font-ui text-[12px] font-normal text-cx-slate">
                                      Zona {s.zona}
                                    </span>
                                  </p>
                                  <p className="mt-0.5 font-ui text-[12px] text-cx-slate cx-tabular">
                                    {formatarPct2026(s.pctMunicipio)} ·{' '}
                                    {formatarNomeTerritorio(s.localNome)}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                                <div className="text-right cx-tabular">
                                  <p className="font-display text-[15px] font-bold leading-tight text-carbon">
                                    {formatarVotos2026(s.votos)}
                                  </p>
                                  <p className="font-ui text-[11px] text-cx-slate">
                                    {s.votos === 1 ? 'voto' : 'votos'}
                                  </p>
                                </div>
                                <ChevronRight
                                  className="h-4 w-4 text-cx-slate/65 transition-transform duration-cx-micro group-hover:translate-x-0.5 group-hover:text-carbon"
                                  aria-hidden="true"
                                />
                              </div>
                            </div>

                            <div className="pl-[42px]">
                              <div className="h-1 w-full overflow-hidden rounded-full bg-cloud">
                                {pctWidth > 0 ? (
                                  <div
                                    className="h-full rounded-full bg-gold"
                                    style={{ width: `${pctWidth}%` }}
                                  />
                                ) : null}
                              </div>
                            </div>
                          </button>
                        </li>
                      )
                    })}
            </ul>
          )}

          {/* Rodapé de carregamento progressivo */}
          {visiveisCount > 0 ? (
            <div className="border-t border-mist/80 bg-pure px-4 py-3 sm:px-5">
              <div className="flex flex-col items-center gap-2.5 sm:flex-row sm:justify-between">
                <p className="font-ui text-[12.5px] text-cx-slate cx-tabular">
                  Exibindo {formatarVotos2026(visiveisCount)} de{' '}
                  {formatarVotos2026(totalListaAtual)}
                </p>
                {temMais ? (
                  <Button
                    variant="secondary"
                    onClick={() =>
                      onStateChange({
                        ...state,
                        visibleCount: state.visibleCount + PAGE_SIZE,
                      })
                    }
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

      {/* Bottom Sheet de Ordenação */}
      </div>
      {sortSheetOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="detalhe-sort-sheet-title"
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
                id="detalhe-sort-sheet-title"
                className="font-display text-[17px] font-bold text-carbon"
              >
                Ordenar resultados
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
              {sortOptions.map((option) => {
                const active = state.sortOption === option.value
                return (
                  <li key={option.value}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onStateChange({
                          ...state,
                          sortOption: option.value,
                          visibleCount: PAGE_SIZE,
                        })
                        setSortSheetOpen(false)
                      }}
                      className={[
                        'flex min-h-[48px] w-full items-center justify-between rounded-[12px] px-3.5 py-2.5 text-left font-ui text-[14.5px] transition-colors duration-cx-press',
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
