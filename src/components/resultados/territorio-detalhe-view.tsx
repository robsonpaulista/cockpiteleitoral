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
import { Button, Card } from '@/components/ui'
import { nomeProprio } from '@/lib/comparativo-ui'
import {
  calcularVotosNominaisCargoNaSecao,
  filtrarEOrdenarDetalhe,
  resumirBairrosMunicipio,
  resumirLocaisMunicipio,
  resumirSecoesMunicipio,
  type DetalheFilterMode,
  type DetalheSortOption,
} from '@/lib/detalhe-municipio'
import {
  formatarPct2026,
  formatarVotos2026,
  type ResultadoSecao2026Local,
  type ResultadoSecao2026Payload,
  type ResultadoSecao2026Secao,
} from '@/lib/resultado-secao-2026'
import { formatarNomeTerritorio } from '@/lib/resultados-format'

const PAGE_SIZE = 40
const SEM_BAIRRO = 'SEM BAIRRO INFORMADO'

const FILTER_MODES: ReadonlyArray<{ value: DetalheFilterMode; label: string }> = [
  { value: 'com-votos', label: 'Com votos' },
  { value: 'todos', label: 'Todos' },
  { value: 'sem-votos', label: 'Sem votos' },
]

export type TerritorioNivel =
  | { tipo: 'bairro'; bairro: string }
  | { tipo: 'local'; localKey: string; bairro: string | null }
  | { tipo: 'secao'; zona: number; secao: number; localKey: string; bairro: string | null }

export interface TerritorioListState {
  bairroTab: 'locais' | 'secoes'
  query: string
  filterMode: DetalheFilterMode
  sortOption: DetalheSortOption
  visibleCount: number
}

export const INITIAL_TERRITORIO_LIST_STATE: TerritorioListState = {
  bairroTab: 'locais',
  query: '',
  filterMode: 'com-votos',
  sortOption: 'votos-desc',
  visibleCount: PAGE_SIZE,
}

interface TerritorioDetalheViewProps {
  nivel: TerritorioNivel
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
  }
  payload: ResultadoSecao2026Payload
  secoesMunicipio: ReadonlyArray<ResultadoSecao2026Secao>
  locaisMap: Map<number, ResultadoSecao2026Local>
  listState: TerritorioListState
  onListStateChange: (next: TerritorioListState) => void
  canSave: boolean
  isSaved: boolean
  shareFeedback: boolean
  onBack: () => void
  onIrParaMunicipio: () => void
  onIrParaBairro: (bairro: string) => void
  onIrParaLocal: (localKey: string, bairro: string | null) => void
  onIrParaSecao: (zona: number, secao: number, localKey: string, bairro: string | null) => void
  onToggleSave: () => void
  onShare: () => void
}

function isBairroIdentificado(bairro: string | null | undefined): bairro is string {
  return Boolean(bairro && bairro.trim() && bairro.trim().toUpperCase() !== SEM_BAIRRO)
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
        <linearGradient id="cx-td-scrim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#18191B" stopOpacity="1" />
          <stop offset="52%" stopColor="#18191B" stopOpacity="0.92" />
          <stop offset="82%" stopColor="#18191B" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0.08" />
        </linearGradient>
        <radialGradient id="cx-td-glow" cx="88%" cy="40%" r="40%">
          <stop offset="0%" stopColor="#F2B900" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="440" height="120" fill="url(#cx-td-glow)" />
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
      <rect width="440" height="120" fill="url(#cx-td-scrim)" />
    </svg>
  )
}

export function TerritorioDetalheView({
  nivel,
  candidato,
  anoEleicao,
  municipio,
  payload,
  secoesMunicipio,
  locaisMap,
  listState,
  onListStateChange,
  canSave,
  isSaved,
  shareFeedback,
  onBack,
  onIrParaMunicipio,
  onIrParaBairro,
  onIrParaLocal,
  onIrParaSecao,
  onToggleSave,
  onShare,
}: TerritorioDetalheViewProps) {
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

  const nomeMunicipio = formatarNomeTerritorio(municipio.nome)
  const metaCandidato = [
    candidato.partido,
    `Nº ${candidato.numero}`,
    nomeProprio(candidato.cargo),
    `Eleição ${anoEleicao}`,
  ]
    .filter(Boolean)
    .join(' · ')

  // Dados agregados do bairro (quando aplicável)
  const bairroKey = nivel.tipo === 'bairro' ? nivel.bairro : nivel.bairro
  const bairroObj = useMemo(() => {
    if (!bairroKey) return null
    const all = resumirBairrosMunicipio(secoesMunicipio, locaisMap, municipio.votos)
    return all.find((b) => b.nome === bairroKey) ?? null
  }, [bairroKey, locaisMap, municipio.votos, secoesMunicipio])

  // Dados agregados do local (quando aplicável)
  const localKeyAtivo = nivel.tipo === 'local' || nivel.tipo === 'secao' ? nivel.localKey : null
  const localObj = useMemo(() => {
    if (!localKeyAtivo) return null
    const all = resumirLocaisMunicipio(secoesMunicipio, locaisMap, municipio.votos, null)
    return all.find((l) => l.key === localKeyAtivo) ?? null
  }, [localKeyAtivo, locaisMap, municipio.votos, secoesMunicipio])

  // Dados da seção (quando nivel.tipo === 'secao')
  const secaoObj = useMemo(() => {
    if (nivel.tipo !== 'secao') return null
    const all = resumirSecoesMunicipio(secoesMunicipio, locaisMap, municipio.votos, {
      localKey: nivel.localKey,
    })
    return all.find((s) => s.zona === nivel.zona && s.secao === nivel.secao) ?? null
  }, [locaisMap, municipio.votos, nivel, secoesMunicipio])

  const votosNominaisCargoSecao = useMemo(() => {
    if (nivel.tipo !== 'secao') return null
    return calcularVotosNominaisCargoNaSecao(
      payload,
      candidato.cargo,
      municipio.codigo,
      nivel.zona,
      nivel.secao,
    )
  }, [candidato.cargo, municipio.codigo, nivel, payload])

  // Listas do nível Bairro (percentuais sobre a votação do candidato NO BAIRRO)
  const locaisDoBairroBase = useMemo(() => {
    if (nivel.tipo !== 'bairro') return []
    const totalBairro = bairroObj?.votos ?? 0
    return resumirLocaisMunicipio(secoesMunicipio, locaisMap, totalBairro, nivel.bairro)
  }, [bairroObj?.votos, locaisMap, nivel, secoesMunicipio])

  const secoesDoBairroBase = useMemo(() => {
    if (nivel.tipo !== 'bairro') return []
    const totalBairro = bairroObj?.votos ?? 0
    return resumirSecoesMunicipio(secoesMunicipio, locaisMap, totalBairro, {
      bairro: nivel.bairro,
    })
  }, [bairroObj?.votos, locaisMap, nivel, secoesMunicipio])

  // Lista do nível Local (percentuais sobre a votação do candidato NO LOCAL)
  const secoesDoLocalBase = useMemo(() => {
    if (nivel.tipo !== 'local') return []
    const totalLocal = localObj?.votos ?? 0
    return resumirSecoesMunicipio(secoesMunicipio, locaisMap, totalLocal, {
      localKey: nivel.localKey,
    })
  }, [localObj?.votos, locaisMap, nivel, secoesMunicipio])

  // Listas filtradas + ordenadas
  const locaisDoBairroFiltrados = useMemo(
    () =>
      filtrarEOrdenarDetalhe(locaisDoBairroBase, {
        filterMode: listState.filterMode,
        sortOption: listState.sortOption,
        query: listState.query,
        getSearchText: (l) => `${l.nome} ${l.endereco} zona ${l.zona}`,
        compareNaturalOrder: (a, b) =>
          a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }) ||
          a.zona - b.zona,
      }),
    [listState.filterMode, listState.query, listState.sortOption, locaisDoBairroBase],
  )

  const secoesFiltradas = useMemo(() => {
    const source = nivel.tipo === 'local' ? secoesDoLocalBase : secoesDoBairroBase
    return filtrarEOrdenarDetalhe(source, {
      filterMode: listState.filterMode,
      sortOption: listState.sortOption,
      query: listState.query,
      getSearchText: (s) => `secao ${s.secao} zona ${s.zona} ${s.localNome}`,
      compareNaturalOrder: (a, b) => a.zona - b.zona || a.secao - b.secao,
    })
  }, [
    listState.filterMode,
    listState.query,
    listState.sortOption,
    nivel.tipo,
    secoesDoBairroBase,
    secoesDoLocalBase,
  ])

  const mostrandoSecoes =
    nivel.tipo === 'local' || (nivel.tipo === 'bairro' && listState.bairroTab === 'secoes')

  const sortOptions: ReadonlyArray<{
    value: DetalheSortOption
    label: string
    shortLabel: string
  }> = [
    { value: 'votos-desc', label: 'Maior votação', shortLabel: 'Maior votação' },
    { value: 'votos-asc', label: 'Menor votação', shortLabel: 'Menor votação' },
    {
      value: 'ordem',
      label: mostrandoSecoes
        ? 'Ordem numérica (Zona / Seção)'
        : 'Ordem alfabética (A–Z)',
      shortLabel: mostrandoSecoes ? 'Numérica' : 'A–Z',
    },
  ]

  const sortLabelAtual =
    sortOptions.find((o) => o.value === listState.sortOption)?.shortLabel ?? 'Maior votação'

  const totalListaAtual = mostrandoSecoes
    ? secoesFiltradas.length
    : locaisDoBairroFiltrados.length
  const visiveisCount = Math.min(listState.visibleCount, totalListaAtual)
  const temMais = visiveisCount < totalListaAtual

  // Breadcrumb compacto e navegável (sem rolagem horizontal)
  const bairroIdentificado = isBairroIdentificado(bairroKey) ? bairroKey : null

  return (
    <>
    <div className="cx-enter mx-auto w-full max-w-[1040px] space-y-3 pb-6 md:pb-2">
      {/* Header mobile padrão */}
      <header className="flex items-center justify-between gap-2 md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar ao nível anterior"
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

      {/* Breadcrumb compacto e navegável */}
      <nav
        aria-label="Navegação territorial"
        className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 font-ui text-[12.5px] text-cx-slate"
      >
        <button
          type="button"
          onClick={onIrParaMunicipio}
          className="max-w-[150px] truncate transition-colors hover:text-carbon focus-visible:outline-none focus-visible:underline sm:max-w-[240px]"
        >
          {nomeMunicipio}
        </button>

        {bairroIdentificado ? (
          <>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-cx-slate/60" aria-hidden="true" />
            {nivel.tipo === 'bairro' ? (
              <span className="max-w-[160px] truncate font-semibold text-carbon sm:max-w-[260px]">
                {formatarNomeTerritorio(bairroIdentificado)}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onIrParaBairro(bairroIdentificado)}
                className="max-w-[140px] truncate transition-colors hover:text-carbon focus-visible:outline-none focus-visible:underline sm:max-w-[220px]"
              >
                {formatarNomeTerritorio(bairroIdentificado)}
              </button>
            )}
          </>
        ) : null}

        {localObj ? (
          <>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-cx-slate/60" aria-hidden="true" />
            {nivel.tipo === 'local' ? (
              <span className="max-w-[180px] truncate font-semibold text-carbon sm:max-w-[300px]">
                {formatarNomeTerritorio(localObj.nome)}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onIrParaLocal(localObj.key, bairroIdentificado)}
                className="max-w-[150px] truncate transition-colors hover:text-carbon focus-visible:outline-none focus-visible:underline sm:max-w-[240px]"
              >
                {formatarNomeTerritorio(localObj.nome)}
              </button>
            )}
          </>
        ) : null}

        {nivel.tipo === 'secao' ? (
          <>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-cx-slate/60" aria-hidden="true" />
            <span className="font-semibold text-carbon cx-tabular">
              Seção {String(nivel.secao).padStart(4, '0')}
            </span>
          </>
        ) : null}
      </nav>

      {/* Cabeçalho de título + ações desktop */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="mb-1 hidden items-center gap-1.5 font-ui text-[13px] font-medium text-cx-slate transition-colors hover:text-carbon md:inline-flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Voltar
          </button>

          <h1 className="font-display text-[24px] font-bold leading-[1.15] tracking-[-0.03em] text-carbon sm:text-[28px]">
            {nivel.tipo === 'bairro'
              ? formatarNomeTerritorio(nivel.bairro)
              : nivel.tipo === 'local'
                ? formatarNomeTerritorio(localObj?.nome ?? 'Local não identificado')
                : `Seção ${String(nivel.secao).padStart(4, '0')} · Zona ${nivel.zona}`}
          </h1>

          <p className="mt-0.5 font-ui text-[13.5px] leading-snug text-cx-slate sm:text-[14.5px]">
            {nivel.tipo === 'bairro'
              ? 'Detalhamento da votação por local e seção.'
              : nivel.tipo === 'local'
                ? [
                    bairroIdentificado ? formatarNomeTerritorio(bairroIdentificado) : null,
                    nomeMunicipio,
                    localObj?.endereco ? formatarNomeTerritorio(localObj.endereco) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : [
                    localObj ? formatarNomeTerritorio(localObj.nome) : 'Local não identificado',
                    bairroIdentificado ? formatarNomeTerritorio(bairroIdentificado) : null,
                    nomeMunicipio,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
          </p>
        </div>

        <div className="hidden shrink-0 items-center gap-2 md:flex">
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

      {/* Cabeçalho contextual do candidato — progressivamente mais compacto nos níveis profundos */}
      {nivel.tipo === 'bairro' ? (
        <section
          aria-label={`Votação de ${nomeProprio(candidato.nome)} no bairro`}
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
                  {metaCandidato}
                </p>
              </div>
            </div>

            <div className="flex items-baseline justify-between border-t border-white/[0.08] pt-2.5 sm:block sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 sm:text-right">
              <p className="font-display text-[25px] font-bold leading-none text-gold cx-tabular sm:text-[27px]">
                {bairroObj ? formatarVotos2026(bairroObj.votos) : '—'}
              </p>
              <p className="mt-1 font-ui text-[11.5px] text-cx-dark-muted">votos no bairro</p>
            </div>
          </div>
        </section>
      ) : (
        /* Níveis Local e Seção: faixa compacta clara (sem grande card escuro) */
        <Card padding="none" className="px-4 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <CandidatoAvatar
                nome={candidato.nome}
                sq={candidato.sq}
                size="sm"
                className="h-9 w-9 shrink-0"
              />
              <div className="min-w-0">
                <p className="truncate font-display text-[15px] font-bold leading-snug text-carbon">
                  {nomeProprio(candidato.nome)}
                </p>
                <p className="truncate font-ui text-[12px] text-cx-slate cx-tabular">
                  {metaCandidato}
                </p>
              </div>
            </div>

            <div className="shrink-0 text-right cx-tabular">
              <p className="font-display text-[22px] font-bold leading-none text-carbon sm:text-[24px]">
                {nivel.tipo === 'local'
                  ? localObj
                    ? formatarVotos2026(localObj.votos)
                    : '—'
                  : secaoObj
                    ? formatarVotos2026(secaoObj.votos)
                    : '—'}
              </p>
              <p className="mt-0.5 font-ui text-[11px] font-medium text-gold-text">
                {nivel.tipo === 'local' ? 'votos no local' : 'votos na seção'}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Nível BAIRRO: 2 indicadores + 2 abas (Locais de votação | Seções) */}
      {nivel.tipo === 'bairro' ? (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <Card padding="none" className="px-3.5 py-3 sm:px-4">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-[12px] items-end gap-[2px]" aria-hidden="true">
                  <span className="h-[5px] w-[2.5px] rounded-[1px] bg-gold" />
                  <span className="h-[8px] w-[2.5px] rounded-[1px] bg-gold" />
                  <span className="h-[12px] w-[2.5px] rounded-[1px] bg-gold" />
                </span>
                <span className="font-ui text-[11.5px] font-medium text-cx-slate">
                  Participação no município
                </span>
              </div>
              <p className="mt-1.5 font-display text-[20px] font-bold leading-tight text-carbon cx-tabular sm:text-[22px]">
                {bairroObj && municipio.votos > 0
                  ? formatarPct2026(bairroObj.pctMunicipio)
                  : '—'}
              </p>
              <p className="mt-0.5 font-ui text-[12px] leading-snug text-cx-slate">
                da votação municipal do candidato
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
                {bairroObj ? (
                  <>
                    {formatarVotos2026(bairroObj.secoesComVoto)}
                    <span className="font-ui text-[13px] font-normal text-cx-slate">
                      /{formatarVotos2026(bairroObj.secoes)}
                    </span>
                  </>
                ) : (
                  '—'
                )}
              </p>
              <p className="mt-0.5 font-ui text-[12px] leading-snug text-cx-slate cx-tabular">
                {bairroObj && bairroObj.secoes > 0
                  ? `${formatarPct2026((bairroObj.secoesComVoto / bairroObj.secoes) * 100)} das seções com votos`
                  : 'sem dados de seções'}
              </p>
            </Card>
          </div>

          {/* 2 abas: Locais de votação | Seções */}
          <div
            role="tablist"
            aria-label="Visualização no bairro"
            className="grid grid-cols-2 rounded-[12px] border border-mist bg-pure p-1"
          >
            {(
              [
                {
                  id: 'locais' as const,
                  label: `Locais de votação (${locaisDoBairroBase.length})`,
                },
                {
                  id: 'secoes' as const,
                  label: `Seções (${secoesDoBairroBase.length})`,
                },
              ] as const
            ).map((tab) => {
              const active = listState.bairroTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() =>
                    onListStateChange({
                      ...listState,
                      bairroTab: tab.id,
                      query: '',
                      visibleCount: PAGE_SIZE,
                    })
                  }
                  className={[
                    'min-h-[38px] rounded-[9px] px-2.5 font-ui text-[13px] transition-colors duration-cx-press cx-tabular',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                    active
                      ? 'bg-carbon font-semibold text-pure'
                      : 'font-medium text-cx-slate hover:text-carbon',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        </>
      ) : null}

      {/* Nível LOCAL: 2 indicadores (sem abas desnecessárias) */}
      {nivel.tipo === 'local' ? (
        <div className="grid grid-cols-2 gap-2.5">
          <Card padding="none" className="px-3.5 py-3 sm:px-4">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex h-[12px] items-end gap-[2px]" aria-hidden="true">
                <span className="h-[5px] w-[2.5px] rounded-[1px] bg-gold" />
                <span className="h-[8px] w-[2.5px] rounded-[1px] bg-gold" />
                <span className="h-[12px] w-[2.5px] rounded-[1px] bg-gold" />
              </span>
              <span className="font-ui text-[11.5px] font-medium text-cx-slate">
                {bairroIdentificado && bairroObj && bairroObj.votos > 0
                  ? 'Participação no bairro'
                  : 'Participação no município'}
              </span>
            </div>
            <p className="mt-1.5 font-display text-[20px] font-bold leading-tight text-carbon cx-tabular sm:text-[22px]">
              {localObj && bairroIdentificado && bairroObj && bairroObj.votos > 0
                ? formatarPct2026((localObj.votos / bairroObj.votos) * 100)
                : localObj && municipio.votos > 0
                  ? formatarPct2026(localObj.pctMunicipio)
                  : '—'}
            </p>
            <p className="mt-0.5 font-ui text-[12px] leading-snug text-cx-slate">
              {bairroIdentificado && bairroObj && bairroObj.votos > 0
                ? 'da votação do candidato no bairro'
                : 'da votação municipal do candidato'}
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
              {localObj ? (
                <>
                  {formatarVotos2026(localObj.secoesComVoto)}
                  <span className="font-ui text-[13px] font-normal text-cx-slate">
                    /{formatarVotos2026(localObj.secoes)}
                  </span>
                </>
              ) : (
                '—'
              )}
            </p>
            <p className="mt-0.5 font-ui text-[12px] leading-snug text-cx-slate cx-tabular">
              {localObj && localObj.secoes > 0
                ? `${formatarPct2026((localObj.secoesComVoto / localObj.secoes) * 100)} das seções com votos`
                : 'sem dados de seções'}
            </p>
          </Card>
        </div>
      ) : null}

      {/* Nível SEÇÃO: indicadores objetivos e ficha de localização */}
      {nivel.tipo === 'secao' ? (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {votosNominaisCargoSecao !== null && votosNominaisCargoSecao > 0 && secaoObj ? (
              <Card padding="none" className="px-4 py-3.5">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex h-[12px] items-end gap-[2px]" aria-hidden="true">
                    <span className="h-[5px] w-[2.5px] rounded-[1px] bg-gold" />
                    <span className="h-[8px] w-[2.5px] rounded-[1px] bg-gold" />
                    <span className="h-[12px] w-[2.5px] rounded-[1px] bg-gold" />
                  </span>
                  <span className="font-ui text-[12px] font-medium text-cx-slate">
                    Participação na seção
                  </span>
                </div>
                <p className="mt-1.5 font-display text-[22px] font-bold leading-tight text-carbon cx-tabular">
                  {formatarPct2026((secaoObj.votos / votosNominaisCargoSecao) * 100)}
                </p>
                <p className="mt-0.5 font-ui text-[12px] text-cx-slate cx-tabular">
                  de {formatarVotos2026(votosNominaisCargoSecao)} votos nominais do cargo nesta seção
                </p>
              </Card>
            ) : null}

            {secaoObj && localObj && localObj.votos > 0 ? (
              <Card padding="none" className="px-4 py-3.5">
                <div className="flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-gold-text" aria-hidden="true" />
                  <span className="font-ui text-[12px] font-medium text-cx-slate">
                    Peso no local de votação
                  </span>
                </div>
                <p className="mt-1.5 font-display text-[22px] font-bold leading-tight text-carbon cx-tabular">
                  {formatarPct2026((secaoObj.votos / localObj.votos) * 100)}
                </p>
                <p className="mt-0.5 font-ui text-[12px] text-cx-slate cx-tabular">
                  dos {formatarVotos2026(localObj.votos)} votos do candidato neste local
                </p>
              </Card>
            ) : null}
          </div>

          <Card padding="none" className="divide-y divide-mist/75 overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-4 py-3">
              <span className="font-ui text-[13px] text-cx-slate">Seção / Zona</span>
              <span className="text-right font-display text-[14px] font-semibold text-carbon cx-tabular">
                Seção {String(nivel.secao).padStart(4, '0')} · Zona {nivel.zona}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 px-4 py-3">
              <span className="font-ui text-[13px] text-cx-slate">Local de votação</span>
              <span className="text-right font-ui text-[13.5px] font-medium text-carbon">
                {formatarNomeTerritorio(localObj?.nome ?? 'Local não identificado')}
              </span>
            </div>
            {localObj?.endereco ? (
              <div className="flex items-start justify-between gap-3 px-4 py-3">
                <span className="font-ui text-[13px] text-cx-slate">Endereço</span>
                <span className="text-right font-ui text-[13.5px] text-carbon">
                  {formatarNomeTerritorio(localObj.endereco)}
                </span>
              </div>
            ) : null}
            {bairroIdentificado ? (
              <div className="flex items-start justify-between gap-3 px-4 py-3">
                <span className="font-ui text-[13px] text-cx-slate">Bairro</span>
                <span className="text-right font-ui text-[13.5px] text-carbon">
                  {formatarNomeTerritorio(bairroIdentificado)}
                </span>
              </div>
            ) : null}
            <div className="flex items-start justify-between gap-3 px-4 py-3">
              <span className="font-ui text-[13px] text-cx-slate">Município</span>
              <span className="text-right font-ui text-[13.5px] text-carbon">
                {nomeMunicipio}
              </span>
            </div>
          </Card>
        </div>
      ) : null}

      {/* Listagem (nos níveis Bairro e Local) */}
      {nivel.tipo === 'bairro' || nivel.tipo === 'local' ? (
        <section aria-labelledby="territorio-lista-heading" className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2
              id="territorio-lista-heading"
              className="font-display text-[17px] font-bold tracking-[-0.02em] text-carbon"
            >
              {mostrandoSecoes ? 'Votação por seção' : 'Votação por local de votação'}
            </h2>
            <span className="font-ui text-[13px] font-medium text-cx-slate cx-tabular">
              {formatarVotos2026(totalListaAtual)}{' '}
              {totalListaAtual === 1 ? 'registro' : 'registros'}
            </span>
          </div>

          {/* Busca + botão compacto de ordenação na mesma linha */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-cx-slate"
                aria-hidden="true"
              />
              <input
                type="search"
                value={listState.query}
                onChange={(e) =>
                  onListStateChange({
                    ...listState,
                    query: e.target.value,
                    visibleCount: PAGE_SIZE,
                  })
                }
                placeholder={
                  mostrandoSecoes ? 'Buscar seção ou zona...' : 'Buscar local de votação...'
                }
                aria-label={
                  mostrandoSecoes ? 'Buscar seção ou zona' : 'Buscar local de votação'
                }
                className="min-h-[44px] w-full rounded-cx-input border border-mist bg-pure py-2 pl-10 pr-9 font-ui text-[14.5px] text-carbon placeholder:text-cx-slate outline-none transition-[border-color,box-shadow] duration-cx-micro focus:border-gold focus:ring-2 focus:ring-gold/20"
              />
              {listState.query.length > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    onListStateChange({ ...listState, query: '', visibleCount: PAGE_SIZE })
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
                listState.sortOption !== 'votos-desc'
                  ? 'border-gold/60 text-gold-text'
                  : 'border-mist text-carbon hover:border-cx-slate/40',
              ].join(' ')}
            >
              <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
              <span className="hidden font-ui text-[13px] font-semibold sm:inline">
                {sortLabelAtual}
              </span>
              {listState.sortOption !== 'votos-desc' ? (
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
              const active = listState.filterMode === mode.value
              return (
                <button
                  key={mode.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onListStateChange({
                      ...listState,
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

          {/* Superfície branca única agrupada */}
          <Card padding="none" className="overflow-hidden">
            {totalListaAtual === 0 ? (
              <div className="px-5 py-10 text-center">
                <MapPin className="mx-auto mb-2 h-5 w-5 text-cx-slate" aria-hidden="true" />
                <p className="font-ui text-[14px] font-medium text-carbon">
                  {listState.query.trim()
                    ? `Nenhum resultado encontrado para "${listState.query.trim()}".`
                    : listState.filterMode === 'com-votos'
                      ? 'Nenhum registro com votos neste filtro.'
                      : 'Nenhum registro sem votos encontrado.'}
                </p>
                {listState.query.trim() || listState.filterMode !== 'todos' ? (
                  <button
                    type="button"
                    onClick={() =>
                      onListStateChange({
                        ...listState,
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
                {!mostrandoSecoes
                  ? locaisDoBairroFiltrados.slice(0, listState.visibleCount).map((l) => {
                      const pctWidth =
                        l.votos <= 0 ? 0 : Math.min(100, Math.max(0, l.pctMunicipio))
                      return (
                        <li key={l.key}>
                          <button
                            type="button"
                            onClick={() => onIrParaLocal(l.key, bairroIdentificado)}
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
                                    {formatarPct2026(l.pctMunicipio)} do bairro ·{' '}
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
                  : secoesFiltradas.slice(0, listState.visibleCount).map((s) => {
                      const pctWidth =
                        s.votos <= 0 ? 0 : Math.min(100, Math.max(0, s.pctMunicipio))
                      const rotuloPct = nivel.tipo === 'local' ? 'do local' : 'do bairro'
                      return (
                        <li key={s.key}>
                          <button
                            type="button"
                            onClick={() =>
                              onIrParaSecao(
                                s.zona,
                                s.secao,
                                s.localKey,
                                isBairroIdentificado(s.bairro) ? s.bairro : null,
                              )
                            }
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
                                    {formatarPct2026(s.pctMunicipio)} {rotuloPct}
                                    {nivel.tipo === 'bairro'
                                      ? ` · ${formatarNomeTerritorio(s.localNome)}`
                                      : ''}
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
                        onListStateChange({
                          ...listState,
                          visibleCount: listState.visibleCount + PAGE_SIZE,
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
      ) : null}

      {/* Bottom Sheet de Ordenação */}
      </div>
      {sortSheetOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="territorio-sort-sheet-title"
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
                id="territorio-sort-sheet-title"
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
                const active = listState.sortOption === option.value
                return (
                  <li key={option.value}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onListStateChange({
                          ...listState,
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
