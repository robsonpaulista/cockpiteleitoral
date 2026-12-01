'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  MapPin,
  Search,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { CandidatoAvatar } from '@/components/candidato-avatar'
import { Button, Card } from '@/components/ui'
import { nomeProprio } from '@/lib/comparativo-ui'
import { formatarPct2026, formatarVotos2026 } from '@/lib/resultado-secao-2026'
import { formatarNomeTerritorio } from '@/lib/resultados-format'
import {
  calcularConcentracaoTop3,
  filtrarEOrdenarRanking,
  rankMunicipios,
  type RankingFilterMode,
  type RankingMunicipioInput,
  type RankingSortOption,
} from '@/lib/ranking-municipios'

const PAGE_SIZE = 40

const SORT_OPTIONS: ReadonlyArray<{
  value: RankingSortOption
  label: string
  shortLabel: string
}> = [
  { value: 'votos-desc', label: 'Maior votação', shortLabel: 'Maior votação' },
  { value: 'votos-asc', label: 'Menor votação', shortLabel: 'Menor votação' },
  { value: 'nome-asc', label: 'Nome do município (A–Z)', shortLabel: 'Nome (A–Z)' },
  {
    value: 'cobertura-desc',
    label: 'Maior cobertura de seções',
    shortLabel: 'Maior cobertura',
  },
  {
    value: 'cobertura-asc',
    label: 'Menor cobertura de seções',
    shortLabel: 'Menor cobertura',
  },
]

const FILTER_MODES: ReadonlyArray<{ value: RankingFilterMode; label: string }> = [
  { value: 'com-votos', label: 'Com votos' },
  { value: 'todos', label: 'Todos' },
  { value: 'sem-votos', label: 'Sem votos' },
]

export interface RankingState {
  query: string
  filterMode: RankingFilterMode
  sortOption: RankingSortOption
  visibleCount: number
}

interface RankingMunicipiosViewProps {
  candidato: {
    nome: string
    numero: string
    partido?: string
    cargo: string
    sq?: string
  }
  anoEleicao: string
  totalVotos: number
  totalMunicipiosBase: number
  municipios: RankingMunicipioInput[]
  state: RankingState
  onStateChange: (next: RankingState) => void
  canSave: boolean
  isSaved: boolean
  shareFeedback: boolean
  onBack: () => void
  onAlterarCandidato: () => void
  onToggleSave: () => void
  onShare: () => void
  onSelecionarMunicipio: (codigo: string) => void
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
        <linearGradient id="cx-rk-scrim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#18191B" stopOpacity="1" />
          <stop offset="52%" stopColor="#18191B" stopOpacity="0.92" />
          <stop offset="82%" stopColor="#18191B" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0.08" />
        </linearGradient>
        <radialGradient id="cx-rk-glow" cx="88%" cy="40%" r="40%">
          <stop offset="0%" stopColor="#F2B900" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="440" height="120" fill="url(#cx-rk-glow)" />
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
      <rect width="440" height="120" fill="url(#cx-rk-scrim)" />
    </svg>
  )
}

export function RankingMunicipiosView({
  candidato,
  anoEleicao,
  totalVotos,
  totalMunicipiosBase,
  municipios,
  state,
  onStateChange,
  canSave,
  isSaved,
  shareFeedback,
  onBack,
  onAlterarCandidato,
  onToggleSave,
  onShare,
  onSelecionarMunicipio,
}: RankingMunicipiosViewProps) {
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

  const ranked = useMemo(() => rankMunicipios(municipios), [municipios])

  const concentracao = useMemo(
    () => calcularConcentracaoTop3(ranked, totalVotos),
    [ranked, totalVotos],
  )

  const municipiosFiltrados = useMemo(
    () =>
      filtrarEOrdenarRanking(ranked, {
        filterMode: state.filterMode,
        sortOption: state.sortOption,
        query: state.query,
      }),
    [ranked, state.filterMode, state.query, state.sortOption],
  )

  const municipiosComVoto = concentracao.totalComVoto
  const totalBase = totalMunicipiosBase || ranked.length
  const visiveis = municipiosFiltrados.slice(0, state.visibleCount)
  const temMais = visiveis.length < municipiosFiltrados.length
  const sortLabelAtual =
    SORT_OPTIONS.find((opt) => opt.value === state.sortOption)?.shortLabel ?? 'Maior votação'

  const metaLinha = [
    candidato.partido,
    `Nº ${candidato.numero}`,
    nomeProprio(candidato.cargo),
    `Eleição ${anoEleicao}`,
  ]
    .filter(Boolean)
    .join(' · ')

  const contadorLabel =
    state.filterMode === 'com-votos'
      ? `${formatarVotos2026(municipiosFiltrados.length)} com votos`
      : state.filterMode === 'sem-votos'
        ? `${formatarVotos2026(municipiosFiltrados.length)} sem votos`
        : `${formatarVotos2026(municipiosFiltrados.length)} municípios`

  return (
    <>
    <div className="cx-enter mx-auto w-full max-w-[1040px] space-y-3 pb-6 md:pb-2">
      {/* Header mobile padrão */}
      <header className="flex items-center justify-between gap-2 md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar aos resultados eleitorais"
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

      {/* Título + Voltar/Ações no desktop */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-1.5 hidden items-center gap-1.5 font-ui text-[13px] font-medium text-cx-slate transition-colors hover:text-carbon md:inline-flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Voltar aos resultados
          </button>
          <h1 className="font-display text-[26px] font-bold leading-[1.15] tracking-[-0.03em] text-carbon sm:text-[30px]">
            Ranking de municípios
          </h1>
          <p className="mt-1 font-ui text-[14.5px] text-cx-slate sm:text-[15px]">
            Explore a votação em cada município.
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

      {/* Card compacto escuro de contexto do candidato */}
      <section
        aria-label={`Contexto da consulta de ${nomeProprio(candidato.nome)}`}
        className="relative overflow-hidden rounded-[18px] bg-carbon p-4 text-pure shadow-[0_10px_28px_-14px_rgba(24,25,27,0.45)] sm:px-5 sm:py-4"
      >
        <CompactDarkBackdrop />

        <div className="relative z-10 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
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

          <div className="flex items-center justify-between gap-4 border-t border-white/[0.08] pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
            <div className="flex items-baseline gap-4">
              <div>
                <p className="font-display text-[22px] font-bold leading-none text-gold cx-tabular sm:text-[24px]">
                  {formatarVotos2026(totalVotos)}
                </p>
                <p className="mt-1 font-ui text-[11px] text-cx-dark-muted">votos recebidos</p>
              </div>
              <div className="border-l border-white/10 pl-4">
                <p className="font-display text-[15px] font-bold leading-none text-pure cx-tabular">
                  {formatarVotos2026(municipiosComVoto)}
                  <span className="font-ui text-[12px] font-normal text-cx-dark-muted">
                    /{formatarVotos2026(totalBase)}
                  </span>
                </p>
                <p className="mt-1 font-ui text-[11px] text-cx-dark-muted">municípios</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onAlterarCandidato}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 font-ui text-[13px] font-semibold text-pure transition-colors duration-cx-press hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Alterar
            </button>
          </div>
        </div>
      </section>

      {/* Frase analítica compacta (sem card) imediatamente abaixo do card do candidato */}
      <div className="flex items-start gap-2 px-1">
        <span
          className="mt-[3px] inline-flex h-[13px] shrink-0 items-end gap-[2px]"
          aria-hidden="true"
        >
          <span className="h-[5px] w-[2.5px] rounded-[1px] bg-gold" />
          <span className="h-[9px] w-[2.5px] rounded-[1px] bg-gold" />
          <span className="h-[13px] w-[2.5px] rounded-[1px] bg-gold" />
        </span>
        <p className="font-ui text-[13.5px] leading-[1.45] text-cx-slate">
          {totalVotos <= 0 || concentracao.quantidadeTop === 0 ? (
            'Não foram registrados votos para este candidato na base consultada.'
          ) : concentracao.quantidadeTop === 1 && concentracao.liderNome ? (
            <>
              {formatarNomeTerritorio(concentracao.liderNome)} concentra{' '}
              <strong className="font-bold text-carbon cx-tabular">
                {formatarPct2026(concentracao.percentualTop)}
              </strong>{' '}
              da votação.
            </>
          ) : (
            <>
              Os {concentracao.quantidadeTop} municípios mais votados concentram{' '}
              <strong className="font-bold text-carbon cx-tabular">
                {formatarPct2026(concentracao.percentualTop)}
              </strong>{' '}
              da votação.
            </>
          )}
        </p>
      </div>

      {/* Cabeçalho da lista + Busca + Controle compacto de filtro e ordenação */}
      <section aria-labelledby="ranking-municipios-heading" className="space-y-2.5 pt-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="ranking-municipios-heading"
            className="font-display text-[17px] font-bold tracking-[-0.02em] text-carbon"
          >
            Municípios
          </h2>
          <span className="font-ui text-[13px] font-medium text-cx-slate cx-tabular">
            {contadorLabel}
          </span>
        </div>

        {/* Busca + Botão compacto de ordenação na mesma linha */}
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
              placeholder="Buscar município..."
              aria-label="Buscar município"
              className="min-h-[44px] w-full rounded-cx-input border border-mist bg-pure py-2 pl-10 pr-9 font-ui text-[14.5px] text-carbon placeholder:text-cx-slate outline-none transition-[border-color,box-shadow] duration-cx-micro focus:border-gold focus:ring-2 focus:ring-gold/20"
            />
            {state.query.length > 0 ? (
              <button
                type="button"
                onClick={() =>
                  onStateChange({ ...state, query: '', visibleCount: PAGE_SIZE })
                }
                aria-label="Limpar busca de município"
                className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-cx-slate hover:bg-cloud hover:text-carbon"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setSortSheetOpen(true)}
            aria-label={`Ordenar municípios: ${sortLabelAtual}`}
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

        {/* Controle segmentado: Com votos | Todos | Sem votos */}
        <div
          role="tablist"
          aria-label="Filtrar municípios por presença de votos"
          className="inline-grid w-full grid-cols-3 rounded-[12px] border border-mist bg-pure p-1 sm:w-auto"
        >
          {FILTER_MODES.map((mode) => {
            const active = state.filterMode === mode.value
            return (
              <button
                key={mode.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() =>
                  onStateChange({
                    ...state,
                    filterMode: mode.value,
                    visibleCount: PAGE_SIZE,
                  })
                }
                className={[
                  'min-h-[38px] rounded-[9px] px-3 font-ui text-[13px] transition-colors duration-cx-press',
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
          {ranked.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="font-ui text-[14.5px] font-medium text-carbon">
                Dados municipais indisponíveis para esta consulta.
              </p>
            </div>
          ) : visiveis.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <MapPin className="mx-auto mb-2.5 h-5 w-5 text-cx-slate" aria-hidden="true" />
              <p className="font-ui text-[14.5px] font-medium text-carbon">
                {state.query.trim()
                  ? `Nenhum município encontrado para "${state.query.trim()}".`
                  : state.filterMode === 'com-votos'
                    ? 'Nenhum município com votos registrados.'
                    : 'Nenhum município sem votos encontrado.'}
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
                  Mostrar todos os municípios
                </button>
              ) : null}
            </div>
          ) : (
            <ul className="divide-y divide-mist/75">
              {visiveis.map((m) => {
                const pctWidth = m.semDados || m.votos <= 0 ? 0 : Math.min(100, Math.max(0, m.pctTotal))

                return (
                  <li key={m.codigo}>
                    <button
                      type="button"
                      disabled={Boolean(m.semDados)}
                      onClick={() => onSelecionarMunicipio(m.codigo)}
                      className="group flex w-full flex-col gap-1.5 px-4 py-2.5 text-left transition-colors duration-cx-press hover:bg-cloud/60 active:bg-cloud disabled:cursor-default disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold sm:px-5"
                    >
                      {/* Linha 1: Posição discreta + Nome do município + Total de votos + Chevron */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span className="w-8 shrink-0 pt-[2px] text-right font-display text-[13px] font-semibold text-cx-slate cx-tabular">
                            {m.posicaoOriginal != null ? `${m.posicaoOriginal}º` : '—'}
                          </span>

                          <div className="min-w-0">
                            <p className="font-display text-[15px] font-semibold leading-snug text-carbon">
                              {formatarNomeTerritorio(m.nome)}
                            </p>
                            {/* Linha 2: Percentual + Cobertura de seções simplificada */}
                            <p className="mt-0.5 font-ui text-[12.5px] text-cx-slate cx-tabular">
                              {m.semDados ? (
                                'Sem dados disponíveis'
                              ) : (
                                <>
                                  {formatarPct2026(m.pctTotal)} do total
                                  {m.secoes > 0 ? (
                                    <>
                                      {' · '}
                                      <span
                                        title={`${formatarVotos2026(m.secoesComVoto)} de ${formatarVotos2026(m.secoes)} seções com votos`}
                                        aria-label={`${formatarVotos2026(m.secoesComVoto)} de ${formatarVotos2026(m.secoes)} seções com votos`}
                                      >
                                        {formatarVotos2026(m.secoesComVoto)}/{formatarVotos2026(m.secoes)} seções
                                      </span>
                                    </>
                                  ) : null}
                                </>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                          <div className="text-right cx-tabular">
                            <p className="font-display text-[15px] font-bold leading-tight text-carbon">
                              {m.semDados ? '—' : formatarVotos2026(m.votos)}
                            </p>
                            {!m.semDados ? (
                              <p className="font-ui text-[11px] text-cx-slate">
                                {m.votos === 1 ? 'voto' : 'votos'}
                              </p>
                            ) : null}
                          </div>
                          {!m.semDados ? (
                            <ChevronRight
                              className="h-4 w-4 text-cx-slate/65 transition-transform duration-cx-micro group-hover:translate-x-0.5 group-hover:text-carbon"
                              aria-hidden="true"
                            />
                          ) : null}
                        </div>
                      </div>

                      {/* Linha 3: Barra proporcional exata ao percentual do total de votos */}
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
          {visiveis.length > 0 ? (
            <div className="border-t border-mist/80 bg-pure px-4 py-3.5 sm:px-5">
              <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
                <p className="font-ui text-[12.5px] text-cx-slate cx-tabular">
                  Exibindo {formatarVotos2026(visiveis.length)} de{' '}
                  {formatarVotos2026(municipiosFiltrados.length)}
                </p>

                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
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
                      Carregar mais municípios
                    </Button>
                  ) : null}

                  {state.filterMode === 'com-votos' &&
                  totalBase > municipiosComVoto &&
                  !state.query.trim() ? (
                    <button
                      type="button"
                      onClick={() =>
                        onStateChange({
                          ...state,
                          filterMode: 'todos',
                          visibleCount: PAGE_SIZE,
                        })
                      }
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-cx-button bg-gold-soft px-4 font-ui text-[13.5px] font-semibold text-gold-text transition-colors duration-cx-press hover:bg-gold/25 sm:w-auto"
                    >
                      Ver todos os municípios ({formatarVotos2026(totalBase)})
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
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
          aria-labelledby="ranking-sort-sheet-title"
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
                id="ranking-sort-sheet-title"
                className="font-display text-[17px] font-bold text-carbon"
              >
                Ordenar municípios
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
