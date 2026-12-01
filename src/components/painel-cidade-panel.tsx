'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  BarChart3,
  Bookmark,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  History,
  Landmark,
  MapPin,
  Search,
  Share2,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react'
import { CandidatoAvatar } from '@/components/candidato-avatar'
import { CidadeCandidatosSection } from '@/components/cidade/cidade-candidatos-section'
import { Button, Card, ErrorState, Skeleton } from '@/components/ui'
import { nomeProprio } from '@/lib/comparativo-ui'
import {
  candidatoTemHistorico,
  formatarPctCidade,
  formatarVotosPainel,
  normalizeMunicipioKey,
  type AnoPartidoPainel,
  type PainelCidadeCandidato,
  type PainelCidadeDetalhe,
  type PainelCidadeMunicipioOpcao,
} from '@/lib/painel-cidade'
import {
  formatarNomeTerritorio,
  formatarSituacaoEleitoral,
} from '@/lib/resultados-format'
import { normalizeSearchText } from '@/lib/services/busca-global-service'
import {
  fetchMunicipiosPainel,
  fetchPainelCidade,
} from '@/lib/services/painel-cidade'
import {
  isConsultationSaved,
  recordRecentConsultation,
  subscribeUserActivity,
  toggleSavedConsultation,
} from '@/lib/services/user-activity-store'

type AnchorId =
  | 'geral'
  | 'prefeito'
  | 'federal'
  | 'estadual'
  | 'vereadores'
  | 'partidos'

const NAV_ANCHORS: ReadonlyArray<{ id: AnchorId; label: string }> = [
  { id: 'geral', label: 'Geral' },
  { id: 'federal', label: 'Federal' },
  { id: 'estadual', label: 'Estadual' },
  { id: 'prefeito', label: 'Prefeito' },
  { id: 'vereadores', label: 'Vereadores' },
  { id: 'partidos', label: 'Partidos' },
]

function badgeSituacaoClasses(tom: 'eleito' | 'suplente' | 'nao-eleito'): string {
  if (tom === 'eleito') {
    return 'bg-semantic-success/12 text-semantic-success border-semantic-success/25'
  }
  if (tom === 'suplente') {
    return 'bg-gold-soft text-gold-text border-gold/30'
  }
  return 'bg-cloud text-cx-slate border-mist'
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
        <linearGradient id="cx-pc-scrim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#18191B" stopOpacity="1" />
          <stop offset="52%" stopColor="#18191B" stopOpacity="0.92" />
          <stop offset="82%" stopColor="#18191B" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0.08" />
        </linearGradient>
        <radialGradient id="cx-pc-glow" cx="88%" cy="40%" r="40%">
          <stop offset="0%" stopColor="#F2B900" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="440" height="120" fill="url(#cx-pc-glow)" />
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
      <rect width="440" height="120" fill="url(#cx-pc-scrim)" />
    </svg>
  )
}

function PainelCidadeSkeleton() {
  return (
    <div className="space-y-3.5">
      <Skeleton className="h-[88px] w-full rounded-[18px]" />
      <Skeleton className="h-[42px] w-full rounded-[12px]" />
      <Skeleton className="h-[150px] w-full rounded-[16px]" />
      <Skeleton className="h-[260px] w-full rounded-[16px]" />
      <Skeleton className="h-[260px] w-full rounded-[16px]" />
    </div>
  )
}

export function PainelCidadePanel({
  userId = null,
  initialMunicipio = '',
}: {
  userId?: string | null
  initialMunicipio?: string
} = {}) {
  const router = useRouter()

  const [municipios, setMunicipios] = useState<PainelCidadeMunicipioOpcao[]>([])
  const [loadingLista, setLoadingLista] = useState<boolean>(true)
  const [erroLista, setErroLista] = useState<string | null>(null)

  const [municipioSel, setMunicipioSel] = useState<string>(initialMunicipio)
  const [detalhe, setDetalhe] = useState<PainelCidadeDetalhe | null>(null)
  const [loadingDetalhe, setLoadingDetalhe] = useState<boolean>(false)
  const [erroDetalhe, setErroDetalhe] = useState<string | null>(null)

  const [activeAnchor, setActiveAnchor] = useState<AnchorId>('geral')
  const [prefeitoExpandido, setPrefeitoExpandido] = useState<boolean>(false)
  const [anoPartido, setAnoPartido] = useState<AnoPartidoPainel>('2026')
  const [partidosExpandido, setPartidosExpandido] = useState<boolean>(false)

  const [pickerAberto, setPickerAberto] = useState<boolean>(false)
  const [buscaMunicipio, setBuscaMunicipio] = useState<string>('')
  const [candidatoSheet, setCandidatoSheet] = useState<PainelCidadeCandidato | null>(null)

  const [isSaved, setIsSaved] = useState<boolean>(false)
  const [shareFeedback, setShareFeedback] = useState<boolean>(false)

  const topRef = useRef<HTMLDivElement>(null)

  // Carrega lista de municípios
  useEffect(() => {
    let alive = true
    setLoadingLista(true)
    fetchMunicipiosPainel()
      .then((lista) => {
        if (!alive) return
        setMunicipios(lista)
        if (initialMunicipio) {
          const alvoKey = normalizeMunicipioKey(initialMunicipio)
          const match = lista.find((m) => normalizeMunicipioKey(m.nome) === alvoKey)
          if (match) setMunicipioSel(match.nome)
        }
      })
      .catch((e: unknown) => {
        if (!alive) return
        setErroLista(e instanceof Error ? e.message : 'Falha ao carregar municípios')
      })
      .finally(() => {
        if (alive) setLoadingLista(false)
      })
    return () => {
      alive = false
    }
  }, [initialMunicipio])

  // Carrega detalhe do município selecionado
  useEffect(() => {
    if (!municipioSel) {
      setDetalhe(null)
      setErroDetalhe(null)
      return
    }
    let alive = true
    setLoadingDetalhe(true)
    setErroDetalhe(null)
    setPrefeitoExpandido(false)
    setPartidosExpandido(false)
    fetchPainelCidade(municipioSel)
      .then((data) => {
        if (!alive) return
        setDetalhe(data)
      })
      .catch((e: unknown) => {
        if (!alive) return
        setDetalhe(null)
        setErroDetalhe(e instanceof Error ? e.message : 'Falha ao carregar painel do município')
      })
      .finally(() => {
        if (alive) setLoadingDetalhe(false)
      })
    return () => {
      alive = false
    }
  }, [municipioSel])

  // Bloqueio de scroll quando algum bottom sheet está aberto
  useEffect(() => {
    if (!pickerAberto && !candidatoSheet) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setPickerAberto(false)
        setCandidatoSheet(null)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [candidatoSheet, pickerAberto])

  // Observa a seção atualmente visível para destacar na barra de âncoras
  useEffect(() => {
    if (!detalhe) return
    const ids: AnchorId[] = ['prefeito', 'federal', 'estadual', 'vereadores', 'partidos']
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]?.target.id) {
          setActiveAnchor(visible[0].target.id as AnchorId)
        }
      },
      { rootMargin: '-120px 0px -60% 0px', threshold: 0.05 },
    )
    for (const id of ids) {
      const el = document.getElementById(`cidade-sec-${id}`)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [detalhe])

  // Salvos & Recentes
  const queryId = detalhe ? `cid:${normalizeSearchText(detalhe.municipio)}` : ''
  const shareHref = detalhe
    ? `/app/cidade?municipio=${encodeURIComponent(detalhe.municipio)}`
    : '/app/cidade'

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
    if (!userId || !detalhe || !queryId) return
    recordRecentConsultation(userId, {
      id: queryId,
      module: 'cidade',
      title: formatarNomeTerritorio(detalhe.municipio),
      context: 'Painel por cidade · Eleições 2024 e 2026',
      href: shareHref,
    })
  }, [detalhe, queryId, shareHref, userId])

  const municipiosFiltradosPicker = useMemo(() => {
    const q = normalizeSearchText(buscaMunicipio)
    if (!q) return municipios
    return municipios.filter((m) => normalizeSearchText(m.nome).includes(q))
  }, [buscaMunicipio, municipios])

  // Prefeitura 2024
  const prefeitosOrdenados = useMemo(() => {
    if (!detalhe) return []
    return [...detalhe.cargos.prefeito2024].sort((a, b) => b.votos - a.votos)
  }, [detalhe])

  const totalVotosPrefeito = useMemo(
    () => prefeitosOrdenados.reduce((acc, c) => acc + c.votos, 0),
    [prefeitosOrdenados],
  )

  const prefeitoEleito = useMemo(() => {
    const eleito = prefeitosOrdenados.find(
      (c) => formatarSituacaoEleitoral(c.situacao, c.urna || c.nome)?.tom === 'eleito',
    )
    return eleito ?? prefeitosOrdenados[0] ?? null
  }, [prefeitosOrdenados])

  const outrosPrefeitos = useMemo(
    () =>
      prefeitoEleito
        ? prefeitosOrdenados.filter(
            (c) => !(c.numero === prefeitoEleito.numero && c.sq === prefeitoEleito.sq),
          )
        : [],
    [prefeitoEleito, prefeitosOrdenados],
  )

  // Vereadores 2024
  const vereadoresEleitosCount = useMemo(() => {
    if (!detalhe) return 0
    return detalhe.cargos.vereador2024.filter(
      (c) => formatarSituacaoEleitoral(c.situacao, c.urna || c.nome)?.tom === 'eleito',
    ).length
  }, [detalhe])

  // Partidos
  const partidosLista = useMemo(() => {
    if (!detalhe) return []
    return [...(detalhe.partidos[anoPartido] ?? [])].sort((a, b) => b.votos - a.votos)
  }, [anoPartido, detalhe])

  const totalVotosPartidos = useMemo(
    () => partidosLista.reduce((acc, p) => acc + p.votos, 0),
    [partidosLista],
  )

  const partidosVisiveis = partidosExpandido ? partidosLista : partidosLista.slice(0, 5)

  function scrollToAnchor(id: AnchorId) {
    setActiveAnchor(id)
    if (id === 'geral') {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    const el = document.getElementById(`cidade-sec-${id}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function handleToggleSave() {
    if (!userId || !detalhe || !queryId) return
    toggleSavedConsultation(userId, {
      id: queryId,
      module: 'cidade',
      title: formatarNomeTerritorio(detalhe.municipio),
      context: 'Painel por cidade · Eleições 2024 e 2026',
      href: shareHref,
    })
  }

  async function handleShare() {
    if (typeof window === 'undefined') return
    const url = `${window.location.origin}${shareHref}`
    try {
      if (navigator.share) {
        await navigator.share({
          title: detalhe
            ? `${formatarNomeTerritorio(detalhe.municipio)} · Cockpit Eleitoral`
            : 'Painel por cidade · Cockpit Eleitoral',
          url,
        })
      } else {
        await navigator.clipboard.writeText(url)
      }
      setShareFeedback(true)
      window.setTimeout(() => setShareFeedback(false), 2000)
    } catch {
      // Cancelado pelo usuário
    }
  }

  return (
    <>
      <div
        ref={topRef}
        className="cx-enter mx-auto w-full max-w-[1040px] space-y-3.5 pb-6 md:pb-2"
      >
        {/* Header mobile padrão */}
        <header className="flex items-center justify-between gap-2 md:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Voltar"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-carbon transition-colors duration-cx-press hover:bg-pure active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link
              href="/app"
              className="inline-flex min-w-0 items-center gap-2 rounded-cx-input pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <span
                className="inline-flex h-[20px] shrink-0 items-end gap-[3px]"
                aria-hidden="true"
              >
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
            {userId && detalhe ? (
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

            {detalhe ? (
              <button
                type="button"
                onClick={() => void handleShare()}
                aria-label="Compartilhar painel da cidade"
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
              Painel por cidade
            </h1>
            <p className="mt-0.5 font-ui text-[14px] text-cx-slate sm:text-[15px]">
              Uma visão completa do cenário eleitoral do município.
            </p>
          </div>

          {detalhe ? (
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

        {/* Estado de carregamento da lista / erro */}
        {loadingLista ? (
          <PainelCidadeSkeleton />
        ) : erroLista ? (
          <ErrorState
            title="Não foi possível carregar os municípios"
            message={erroLista}
            action={
              <Button variant="secondary" onClick={() => window.location.reload()}>
                Tentar novamente
              </Button>
            }
          />
        ) : !municipioSel ? (
          /* Estado inicial sem município selecionado */
          <Card padding="lg" className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-text">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-[16px] font-bold text-carbon">
                  Escolha um município
                </h2>
                <p className="mt-0.5 font-ui text-[13.5px] text-cx-slate">
                  Veja em uma única página prefeito, deputados federais, deputados estaduais, vereadores e votação por partido.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPickerAberto(true)}
              className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-cx-input border border-mist bg-pure px-4 font-ui text-[14.5px] font-medium text-cx-slate transition-colors hover:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <span className="inline-flex items-center gap-2.5">
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Buscar município...</span>
              </span>
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </Card>
        ) : (
          <>
            {/* 4. Card premium escuro de identidade do município (sem código técnico) */}
            <section
              aria-label={`Município selecionado: ${formatarNomeTerritorio(municipioSel)}`}
              className="relative overflow-hidden rounded-[18px] bg-carbon p-4 text-pure shadow-[0_10px_28px_-14px_rgba(24,25,27,0.45)] sm:px-5 sm:py-4"
            >
              <CompactDarkBackdrop />
              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
                    <MapPin className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-[19px] font-bold leading-snug text-pure sm:text-[21px]">
                      {formatarNomeTerritorio(municipioSel)} – PI
                    </p>
                    <p className="mt-0.5 font-ui text-[12.5px] text-cx-dark-muted">
                      Eleições 2024 e 2026
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setPickerAberto(true)}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 font-ui text-[13px] font-semibold text-pure transition-colors hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Alterar
                </button>
              </div>
            </section>

            {/* 5. Navegação rápida por âncoras (grid 3×2 no mobile, 6 colunas no desktop) */}
            <nav
              aria-label="Seções do painel do município"
              className="sticky top-0 z-30 -mx-1 bg-cloud/95 px-1 py-2 backdrop-blur-sm md:top-16"
            >
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6 sm:gap-2">
                {NAV_ANCHORS.map((anchor) => {
                  const active = activeAnchor === anchor.id
                  return (
                    <button
                      key={anchor.id}
                      type="button"
                      onClick={() => scrollToAnchor(anchor.id)}
                      className={[
                        'inline-flex min-h-[38px] w-full items-center justify-center rounded-full border px-2 font-ui text-[12.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                        active
                          ? 'border-carbon bg-carbon font-semibold text-pure'
                          : 'border-mist bg-pure font-medium text-cx-slate hover:border-cx-slate/40 hover:text-carbon',
                      ].join(' ')}
                    >
                      {anchor.label}
                    </button>
                  )
                })}
              </div>
            </nav>

            {loadingDetalhe ? (
              <PainelCidadeSkeleton />
            ) : erroDetalhe || !detalhe ? (
              <ErrorState
                title="Não foi possível carregar os dados do município"
                message={erroDetalhe || 'Dados indisponíveis no momento.'}
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      const atual = municipioSel
                      setMunicipioSel('')
                      window.setTimeout(() => setMunicipioSel(atual), 0)
                    }}
                  >
                    Tentar novamente
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                {/* 1. Prefeitura — 2024 */}
                <section id="cidade-sec-prefeito" className="scroll-mt-28">
                  <Card padding="none" className="overflow-hidden">
                    <div className="flex items-start gap-2.5 border-b border-mist/75 px-4 py-3.5 sm:px-5">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-gold-soft text-gold-text">
                        <Landmark className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <div className="flex items-baseline gap-2">
                          <h2 className="font-display text-[16.5px] font-bold tracking-[-0.015em] text-carbon">
                            Prefeitura
                          </h2>
                          <span className="font-ui text-[12px] font-medium text-cx-slate cx-tabular">
                            2024
                          </span>
                        </div>
                        <p className="mt-0.5 font-ui text-[12.5px] text-cx-slate cx-tabular">
                          {prefeitosOrdenados.length}{' '}
                          {prefeitosOrdenados.length === 1
                            ? 'candidatura com votos'
                            : 'candidaturas com votos'}
                        </p>
                      </div>
                    </div>

                    {!prefeitoEleito ? (
                      <div className="px-4 py-8 text-center font-ui text-[13.5px] text-cx-slate">
                        Dados de prefeitura indisponíveis para este município.
                      </div>
                    ) : (
                      <>
                        {/* Prefeito eleito em destaque limpo */}
                        {(() => {
                          const sit = formatarSituacaoEleitoral(
                            prefeitoEleito.situacao,
                            prefeitoEleito.urna || prefeitoEleito.nome,
                          )
                          const pct =
                            totalVotosPrefeito > 0
                              ? (prefeitoEleito.votos / totalVotosPrefeito) * 100
                              : null
                          return (
                            <button
                              type="button"
                              onClick={() => setCandidatoSheet(prefeitoEleito)}
                              className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-cloud/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold sm:px-5"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="relative shrink-0">
                                  <CandidatoAvatar
                                    nome={prefeitoEleito.urna || prefeitoEleito.nome}
                                    sq={prefeitoEleito.sq}
                                    ano="2024"
                                    size="md"
                                    className="h-12 w-12"
                                  />
                                  {candidatoTemHistorico(prefeitoEleito) ? (
                                    <span
                                      title="Possui histórico em outras eleições"
                                      className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-pure bg-gold text-carbon"
                                    >
                                      <History className="h-2.5 w-2.5" aria-hidden="true" />
                                    </span>
                                  ) : null}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-display text-[15.5px] font-bold leading-snug text-carbon">
                                    {nomeProprio(prefeitoEleito.urna || prefeitoEleito.nome)}
                                  </p>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-ui text-[12.5px] text-cx-slate cx-tabular">
                                    <span>
                                      {[prefeitoEleito.partido, `Nº ${prefeitoEleito.numero}`]
                                        .filter(Boolean)
                                        .join(' · ')}
                                    </span>
                                    {sit ? (
                                      <span
                                        className={[
                                          'inline-flex rounded-full border px-2 py-[1px] text-[11px] font-semibold',
                                          badgeSituacaoClasses(sit.tom),
                                        ].join(' ')}
                                      >
                                        {sit.rotulo}
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <div className="text-right cx-tabular">
                                  <p className="font-display text-[17px] font-bold leading-tight text-carbon">
                                    {formatarVotosPainel(prefeitoEleito.votos)}
                                  </p>
                                  <p className="font-ui text-[12px] text-cx-slate">
                                    {pct !== null ? formatarPctCidade(pct) : '—'}
                                  </p>
                                </div>
                                <ChevronRight
                                  className="h-4 w-4 text-cx-slate/65 transition-transform duration-cx-micro group-hover:translate-x-0.5 group-hover:text-carbon"
                                  aria-hidden="true"
                                />
                              </div>
                            </button>
                          )
                        })()}

                        {/* Demais candidatos à prefeitura (quando expandido) */}
                        {prefeitoExpandido && outrosPrefeitos.length > 0 ? (
                          <ul className="divide-y divide-mist/70 border-t border-mist/75">
                            {outrosPrefeitos.map((c) => {
                              const sit = formatarSituacaoEleitoral(c.situacao, c.urna || c.nome)
                              const pct =
                                totalVotosPrefeito > 0
                                  ? (c.votos / totalVotosPrefeito) * 100
                                  : null
                              return (
                                <li key={`${c.numero}-${c.sq}`}>
                                  <button
                                    type="button"
                                    onClick={() => setCandidatoSheet(c)}
                                    className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-cloud/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold sm:px-5"
                                  >
                                    <div className="flex min-w-0 items-center gap-2.5">
                                      <CandidatoAvatar
                                        nome={c.urna || c.nome}
                                        sq={c.sq}
                                        ano="2024"
                                        size="sm"
                                        className="h-9 w-9 shrink-0"
                                      />
                                      <div className="min-w-0">
                                        <p className="truncate font-display text-[14px] font-semibold text-carbon">
                                          {nomeProprio(c.urna || c.nome)}
                                        </p>
                                        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 font-ui text-[12px] text-cx-slate cx-tabular">
                                          <span>
                                            {[c.partido, `Nº ${c.numero}`].filter(Boolean).join(' · ')}
                                          </span>
                                          {sit ? (
                                            <span
                                              className={[
                                                'inline-flex rounded-full border px-1.5 py-[1px] text-[10.5px] font-semibold',
                                                badgeSituacaoClasses(sit.tom),
                                              ].join(' ')}
                                            >
                                              {sit.rotulo}
                                            </span>
                                          ) : null}
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-1.5">
                                      <div className="text-right cx-tabular">
                                        <p className="font-display text-[14.5px] font-bold text-carbon">
                                          {formatarVotosPainel(c.votos)}
                                        </p>
                                        <p className="font-ui text-[11.5px] text-cx-slate">
                                          {pct !== null ? formatarPctCidade(pct) : '—'}
                                        </p>
                                      </div>
                                      <ChevronRight
                                        className="h-4 w-4 text-cx-slate/65"
                                        aria-hidden="true"
                                      />
                                    </div>
                                  </button>
                                </li>
                              )
                            })}
                          </ul>
                        ) : null}

                        <div className="border-t border-mist/75 bg-pure px-4 py-3 sm:px-5">
                          <p className="mb-2 font-ui text-[11.5px] text-cx-slate">
                            Percentual sobre os votos nominais para prefeito no município.
                          </p>
                          {outrosPrefeitos.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => setPrefeitoExpandido((v) => !v)}
                              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-cx-button bg-gold-soft px-4 font-ui text-[13px] font-semibold text-gold-text transition-colors hover:bg-gold/25 sm:w-auto"
                            >
                              {prefeitoExpandido ? (
                                <>
                                  Recolher candidatos
                                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                                </>
                              ) : (
                                <>
                                  Ver todos os {prefeitosOrdenados.length} candidatos
                                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                                </>
                              )}
                            </button>
                          ) : null}
                        </div>
                      </>
                    )}
                  </Card>
                </section>

                {/* 2. Deputados federais — 2026 */}
                <CidadeCandidatosSection
                  id="cidade-sec-federal"
                  titulo="Deputados federais"
                  ano="2026"
                  subtituloHeader={`${formatarVotosPainel(detalhe.cargos.federal2026.length)} candidatos com votos no município`}
                  icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
                  candidatos={detalhe.cargos.federal2026}
                  modoPercentual="total-candidato"
                  onSelecionarCandidato={setCandidatoSheet}
                />

                {/* 3. Deputados estaduais — 2026 */}
                <CidadeCandidatosSection
                  id="cidade-sec-estadual"
                  titulo="Deputados estaduais"
                  ano="2026"
                  subtituloHeader={`${formatarVotosPainel(detalhe.cargos.estadual2026.length)} candidatos com votos no município`}
                  icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
                  candidatos={detalhe.cargos.estadual2026}
                  modoPercentual="total-candidato"
                  onSelecionarCandidato={setCandidatoSheet}
                />

                {/* 4. Câmara municipal — 2024 */}
                <CidadeCandidatosSection
                  id="cidade-sec-vereadores"
                  titulo="Câmara municipal"
                  ano="2024"
                  subtituloHeader={`${formatarVotosPainel(vereadoresEleitosCount)} vereadores eleitos · ${formatarVotosPainel(detalhe.cargos.vereador2024.length)} candidaturas com votos`}
                  icon={<Users className="h-4 w-4" aria-hidden="true" />}
                  candidatos={detalhe.cargos.vereador2024}
                  modoPercentual="cargo-municipio"
                  onSelecionarCandidato={setCandidatoSheet}
                />

                {/* 5. Votação por partido */}
                <section id="cidade-sec-partidos" className="scroll-mt-28">
                  <Card padding="none" className="overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-mist/75 px-4 py-3.5 sm:px-5">
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-gold-soft text-gold-text">
                          <BarChart3 className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <h2 className="font-display text-[16.5px] font-bold tracking-[-0.015em] text-carbon">
                            Votação por partido
                          </h2>
                          <p className="mt-0.5 font-ui text-[12px] text-cx-slate">
                            {anoPartido === '2026'
                              ? 'Soma de votos nominais para Deputado Federal e Estadual'
                              : 'Soma de votos nominais para Prefeito e Vereador'}
                          </p>
                        </div>
                      </div>

                      <div
                        role="group"
                        aria-label="Selecionar eleição da votação por partido"
                        className="inline-grid grid-cols-2 rounded-[10px] border border-mist bg-cloud p-0.5"
                      >
                        {(['2026', '2024'] as const).map((ano) => {
                          const active = anoPartido === ano
                          return (
                            <button
                              key={ano}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                setAnoPartido(ano)
                                setPartidosExpandido(false)
                              }}
                              className={[
                                'min-h-[32px] rounded-[8px] px-3 font-ui text-[12.5px] transition-colors cx-tabular',
                                active
                                  ? 'bg-carbon font-semibold text-pure'
                                  : 'font-medium text-cx-slate hover:text-carbon',
                              ].join(' ')}
                            >
                              {ano}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {partidosLista.length === 0 ? (
                      <div className="px-4 py-8 text-center font-ui text-[13.5px] text-cx-slate">
                        Sem dados de votação partidária para {anoPartido} neste município.
                      </div>
                    ) : (
                      <>
                        <ul className="divide-y divide-mist/70">
                          {partidosVisiveis.map((p) => {
                            const pct =
                              totalVotosPartidos > 0
                                ? (p.votos / totalVotosPartidos) * 100
                                : 0
                            return (
                              <li key={p.partido} className="px-4 py-3 sm:px-5">
                                <div className="flex items-baseline justify-between gap-2">
                                  <div className="flex min-w-0 items-baseline gap-2">
                                    <span className="font-display text-[14.5px] font-bold text-carbon">
                                      {p.partido}
                                    </span>
                                    {p.eleitos > 0 ? (
                                      <span className="font-ui text-[11.5px] text-cx-slate cx-tabular">
                                        {p.eleitos} {p.eleitos === 1 ? 'eleito' : 'eleitos'}
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="shrink-0 text-right font-ui text-[13px] cx-tabular">
                                    <strong className="font-display font-bold text-carbon">
                                      {formatarVotosPainel(p.votos)}
                                    </strong>
                                    <span className="ml-1.5 text-[12px] text-cx-slate">
                                      {formatarPctCidade(pct)}
                                    </span>
                                  </div>
                                </div>
                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-cloud">
                                  {pct > 0 ? (
                                    <div
                                      className="h-full rounded-full bg-gold"
                                      style={{ width: `${Math.min(100, pct)}%` }}
                                    />
                                  ) : null}
                                </div>
                              </li>
                            )
                          })}
                        </ul>

                        <div className="border-t border-mist/75 bg-pure px-4 py-3 sm:px-5">
                          <p className="mb-2 font-ui text-[11.5px] leading-snug text-cx-slate">
                            {anoPartido === '2026'
                              ? 'Soma de votos nominais dos cargos de 2026 (não equivale ao número de eleitores). Quantidade de eleitos considera candidatos eleitos no resultado geral com votos no município.'
                              : 'Soma de votos nominais para Prefeito e Vereador em 2024 (não equivale ao número de eleitores). Quantidade de eleitos refere-se aos cargos municipais.'}
                          </p>
                          {partidosLista.length > 5 ? (
                            <button
                              type="button"
                              onClick={() => setPartidosExpandido((v) => !v)}
                              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-cx-button bg-gold-soft px-4 font-ui text-[13px] font-semibold text-gold-text transition-colors hover:bg-gold/25 sm:w-auto"
                            >
                              {partidosExpandido ? (
                                <>
                                  Recolher partidos
                                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                                </>
                              ) : (
                                <>
                                  Ver todos os {partidosLista.length} partidos
                                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                                </>
                              )}
                            </button>
                          ) : null}
                        </div>
                      </>
                    )}
                  </Card>
                </section>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Sheet: Seletor de município */}
      {pickerAberto ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cidade-picker-title"
          className="fixed inset-0 z-[60] flex items-end justify-center bg-carbon/50 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPickerAberto(false)
          }}
        >
          <div
            className="cx-enter flex max-h-[82vh] w-full max-w-[460px] flex-col rounded-t-[24px] bg-pure p-5 shadow-[0_-12px_36px_rgba(24,25,27,0.25)] sm:rounded-[20px]"
            style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
          >
            <div className="mb-3 flex justify-center sm:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-mist" />
            </div>

            <div className="mb-3 flex items-center justify-between gap-2">
              <h3
                id="cidade-picker-title"
                className="font-display text-[17px] font-bold text-carbon"
              >
                Selecionar município
              </h3>
              <button
                type="button"
                onClick={() => setPickerAberto(false)}
                aria-label="Fechar seletor de município"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-cx-slate hover:bg-cloud hover:text-carbon"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="relative mb-3">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-slate"
                aria-hidden="true"
              />
              <input
                type="search"
                value={buscaMunicipio}
                onChange={(e) => setBuscaMunicipio(e.target.value)}
                placeholder="Buscar município..."
                aria-label="Buscar município"
                autoFocus
                className="min-h-[44px] w-full rounded-cx-input border border-mist bg-pure py-2 pl-10 pr-3 font-ui text-[14.5px] text-carbon placeholder:text-cx-slate outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
              />
            </div>

            <ul className="flex-1 divide-y divide-mist/60 overflow-y-auto">
              {municipiosFiltradosPicker.map((m) => {
                const active =
                  normalizeMunicipioKey(m.nome) === normalizeMunicipioKey(municipioSel)
                return (
                  <li key={m.codigo || m.nome}>
                    <button
                      type="button"
                      onClick={() => {
                        setMunicipioSel(m.nome)
                        setPickerAberto(false)
                        setBuscaMunicipio('')
                      }}
                      className={[
                        'flex min-h-[46px] w-full items-center justify-between px-3 py-2 text-left font-ui text-[14.5px] transition-colors',
                        active
                          ? 'rounded-[10px] bg-gold-soft font-semibold text-gold-text'
                          : 'text-carbon hover:bg-cloud/70',
                      ].join(' ')}
                    >
                      <span>{formatarNomeTerritorio(m.nome)}</span>
                      {active ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                    </button>
                  </li>
                )
              })}
              {municipiosFiltradosPicker.length === 0 ? (
                <li className="py-8 text-center font-ui text-[13.5px] text-cx-slate">
                  Nenhum município encontrado.
                </li>
              ) : null}
            </ul>
          </div>
        </div>
      ) : null}

      {/* Bottom Sheet: Detalhe rápido e histórico político do candidato */}
      {candidatoSheet ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cidade-cand-sheet-title"
          className="fixed inset-0 z-[60] flex items-end justify-center bg-carbon/50 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCandidatoSheet(null)
          }}
        >
          <div
            className="cx-enter w-full max-w-[460px] rounded-t-[24px] bg-pure p-5 shadow-[0_-12px_36px_rgba(24,25,27,0.25)] sm:rounded-[20px]"
            style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
          >
            <div className="mb-3 flex justify-center sm:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-mist" />
            </div>

            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <CandidatoAvatar
                  nome={candidatoSheet.urna || candidatoSheet.nome}
                  sq={candidatoSheet.sq}
                  ano={candidatoSheet.ano}
                  size="md"
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <h3
                    id="cidade-cand-sheet-title"
                    className="font-display text-[17px] font-bold leading-snug text-carbon"
                  >
                    {nomeProprio(candidatoSheet.urna || candidatoSheet.nome)}
                  </h3>
                  <p className="mt-0.5 font-ui text-[12.5px] text-cx-slate cx-tabular">
                    {[
                      candidatoSheet.partido,
                      `Nº ${candidatoSheet.numero}`,
                      nomeProprio(candidatoSheet.cargo),
                      candidatoSheet.ano,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCandidatoSheet(null)}
                aria-label="Fechar detalhes do candidato"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-cx-slate hover:bg-cloud hover:text-carbon"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 rounded-[14px] border border-mist/80 bg-cloud/50 px-4 py-3">
              <p className="font-ui text-[12px] text-cx-slate">
                Votação em {formatarNomeTerritorio(municipioSel)} ({candidatoSheet.ano})
              </p>
              <p className="mt-0.5 font-display text-[22px] font-bold text-carbon cx-tabular">
                {formatarVotosPainel(candidatoSheet.votos)} votos
              </p>
            </div>

            {candidatoSheet.historico && candidatoSheet.historico.eleicoes.length > 0 ? (
              <div className="mt-4">
                <p className="mb-2 font-display text-[13.5px] font-bold text-carbon">
                  Trajetória no município
                </p>
                <ul className="space-y-1.5">
                  {candidatoSheet.historico.eleicoes.map((el) => (
                    <li
                      key={`${el.ano}-${el.cargo}-${el.numero}`}
                      className="flex items-center justify-between gap-2 rounded-[10px] border border-mist/70 bg-pure px-3 py-2 font-ui text-[12.5px] cx-tabular"
                    >
                      <span className="min-w-0 truncate text-carbon">
                        <strong className="font-semibold">{el.ano}</strong> ·{' '}
                        {nomeProprio(el.cargo)} (Nº {el.numero})
                      </span>
                      <span className="shrink-0 font-semibold text-carbon">
                        {formatarVotosPainel(el.votos)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {candidatoSheet.ano === '2026' ? (
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Link
                  href={`/app/resultados?candidato=${encodeURIComponent(candidatoSheet.urna || candidatoSheet.nome)}&cargo=${encodeURIComponent(candidatoSheet.cargo)}`}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-cx-button bg-carbon px-4 font-ui text-[13.5px] font-semibold text-pure transition-colors hover:bg-carbon/90"
                >
                  Ver resultados 2026
                </Link>
                <Link
                  href={`/app/evolucao?cargo=${encodeURIComponent(candidatoSheet.cargo)}&numero=${encodeURIComponent(candidatoSheet.numero)}`}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-cx-button border border-mist bg-pure px-4 font-ui text-[13.5px] font-semibold text-carbon transition-colors hover:bg-cloud"
                >
                  Histórico político
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  )
}
