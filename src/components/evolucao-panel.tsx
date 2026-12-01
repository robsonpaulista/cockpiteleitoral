'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  History,
  MapPin,
  Minus,
  Search,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { CandidatoAvatar } from '@/components/candidato-avatar'
import { CandidatePickerSheet } from '@/components/resultados/candidate-picker-sheet'
import { Button, Card, ErrorState, Skeleton } from '@/components/ui'
import { nomeProprio } from '@/lib/comparativo-ui'
import { formatarDeltaPct, formatarDeltaVotos } from '@/lib/evolucao-historica'
import {
  formatarVotos2026,
  listarCandidatos2026,
  type ResultadoSecao2026Payload,
} from '@/lib/resultado-secao-2026'
import {
  formatarNomeTerritorio,
  formatarSituacaoEleitoral,
} from '@/lib/resultados-format'
import { normalizeSearchText } from '@/lib/services/busca-global-service'
import {
  fetchEvolucaoComparar,
  type EvolucaoCompararResponse,
  type MatchAnoResumo,
} from '@/lib/services/evolucao'
import { fetchResultadoSecao2026 } from '@/lib/services/resultado-secao-2026'
import {
  isConsultationSaved,
  recordRecentConsultation,
  subscribeUserActivity,
  toggleSavedConsultation,
} from '@/lib/services/user-activity-store'

const PAGE_SIZE = 40

type VariacaoFilter = 'todos' | 'alta' | 'queda' | 'igual'
type MunicipioSortOption =
  | 'nome-asc'
  | 'nome-desc'
  | 'delta-desc'
  | 'delta-asc'
  | 'votos2026-desc'

const VARIACAO_FILTERS: ReadonlyArray<{ value: VariacaoFilter; label: string }> = [
  { value: 'todos', label: 'Todos' },
  { value: 'alta', label: 'Aumento' },
  { value: 'queda', label: 'Redução' },
  { value: 'igual', label: 'Igual' },
]

const SORT_OPTIONS: ReadonlyArray<{
  value: MunicipioSortOption
  label: string
  shortLabel: string
}> = [
  { value: 'nome-asc', label: 'Município (A–Z)', shortLabel: 'A–Z' },
  { value: 'nome-desc', label: 'Município (Z–A)', shortLabel: 'Z–A' },
  {
    value: 'delta-desc',
    label: 'Maior aumento / variação (decrescente)',
    shortLabel: 'Variação ↓',
  },
  {
    value: 'delta-asc',
    label: 'Maior redução / variação (crescente)',
    shortLabel: 'Variação ↑',
  },
  { value: 'votos2026-desc', label: 'Maior votação em 2026', shortLabel: 'Maior em 2026' },
]

function normalizarCargoComparavel(cargo: string): string {
  return normalizeSearchText(cargo)
}

/**
 * Deriva a sigla oficial TSE do partido a partir dos 2 primeiros dígitos do número eleitoral,
 * respeitando a nomenclatura vigente em cada eleição (2022 vs 2024).
 */
function siglaPartidoPorNumero(numero: string, ano: 2022 | 2024): string | null {
  const digits = numero.replace(/\D/g, '')
  if (digits.length < 2) return null
  const prefixo = digits.slice(0, 2)
  const mapaBase: Record<string, string> = {
    '10': 'REPUBLICANOS',
    '11': 'PP',
    '12': 'PDT',
    '13': 'PT',
    '14': ano === 2022 ? 'PTB' : 'PRD',
    '15': 'MDB',
    '16': 'PSTU',
    '18': 'REDE',
    '19': 'PODE',
    '20': 'PSC',
    '21': 'PCB',
    '22': 'PL',
    '23': 'CIDADANIA',
    '25': 'PRD',
    '27': 'DC',
    '28': 'PRTB',
    '29': 'PCO',
    '30': 'NOVO',
    '33': ano === 2022 ? 'PMN' : 'MOBILIZA',
    '35': 'PMB',
    '36': 'AGIR',
    '40': 'PSB',
    '43': 'PV',
    '44': 'UNIÃO',
    '45': 'PSDB',
    '50': 'PSOL',
    '51': 'PATRIOTA',
    '55': 'PSD',
    '65': 'PCdoB',
    '70': 'AVANTE',
    '77': 'SOLIDARIEDADE',
    '80': 'UP',
    '90': 'PROS',
  }
  return mapaBase[prefixo] ?? null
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
        <linearGradient id="cx-hp-scrim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#18191B" stopOpacity="1" />
          <stop offset="52%" stopColor="#18191B" stopOpacity="0.92" />
          <stop offset="82%" stopColor="#18191B" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0.08" />
        </linearGradient>
        <radialGradient id="cx-hp-glow" cx="88%" cy="40%" r="40%">
          <stop offset="0%" stopColor="#F2B900" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#18191B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="440" height="120" fill="url(#cx-hp-glow)" />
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
      <rect width="440" height="120" fill="url(#cx-hp-scrim)" />
    </svg>
  )
}

function HistoricoSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1040px] space-y-3 pb-6">
      <Skeleton className="h-[108px] w-full rounded-[18px]" />
      <Skeleton className="h-[230px] w-full rounded-[16px]" />
      <Skeleton className="h-[140px] w-full rounded-[16px]" />
      <Skeleton className="h-[260px] w-full rounded-[16px]" />
    </div>
  )
}

function badgeSituacaoClasses(tom: 'eleito' | 'suplente' | 'nao-eleito'): string {
  if (tom === 'eleito') {
    return 'bg-semantic-success/12 text-semantic-success border-semantic-success/25'
  }
  if (tom === 'suplente') {
    return 'bg-gold-soft text-gold-text border-gold/30'
  }
  return 'bg-cloud text-cx-slate border-mist'
}

export function EvolucaoPanel({
  userId = null,
  initialCargo = '',
  initialNumero = '',
}: {
  userId?: string | null
  initialCargo?: string
  initialNumero?: string
} = {}) {
  const router = useRouter()

  const [payload, setPayload] = useState<ResultadoSecao2026Payload | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [erro, setErro] = useState<string | null>(null)

  const [cargo, setCargo] = useState<string>(initialCargo)
  const [candidatoId, setCandidatoId] = useState<string>('')
  const [filtrosAbertos, setFiltrosAbertos] = useState<boolean>(!initialNumero)
  const [pickerAberto, setPickerAberto] = useState<boolean>(false)

  const [comparar, setComparar] = useState<EvolucaoCompararResponse | null>(null)
  const [loadingCmp, setLoadingCmp] = useState<boolean>(false)
  const [erroCmp, setErroCmp] = useState<string | null>(null)

  const [busca, setBusca] = useState<string>('')
  const [visiveis, setVisiveis] = useState<number>(PAGE_SIZE)
  const [sortOption, setSortOption] = useState<MunicipioSortOption>('nome-asc')
  const [filtroVariacao, setFiltroVariacao] = useState<VariacaoFilter>('todos')
  const [sortSheetOpen, setSortSheetOpen] = useState<boolean>(false)

  const [isSaved, setIsSaved] = useState<boolean>(false)
  const [shareFeedback, setShareFeedback] = useState<boolean>(false)

  useEffect(() => {
    let alive = true
    setLoading(true)
    fetchResultadoSecao2026()
      .then((data) => {
        if (!alive) return
        setPayload(data)
        if (initialNumero) {
          const lista = listarCandidatos2026(data)
          const found = lista.find(
            (c) =>
              c.numero === initialNumero &&
              (!initialCargo || c.cargo.toLowerCase() === initialCargo.toLowerCase()),
          )
          if (found) {
            setCargo(found.cargo)
            setCandidatoId(found.id)
            setFiltrosAbertos(false)
          }
        }
      })
      .catch((e: unknown) => {
        if (!alive) return
        setErro(e instanceof Error ? e.message : 'Falha ao carregar candidatos')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [initialCargo, initialNumero])

  useEffect(() => {
    if (!candidatoId) {
      setComparar(null)
      setErroCmp(null)
      return
    }
    let alive = true
    setLoadingCmp(true)
    setErroCmp(null)
    fetchEvolucaoComparar(candidatoId)
      .then((data) => {
        if (!alive) return
        setComparar(data)
        setVisiveis(PAGE_SIZE)
        setFiltroVariacao('todos')
        setBusca('')
        setSortOption('nome-asc')
      })
      .catch((e: unknown) => {
        if (!alive) return
        setComparar(null)
        setErroCmp(e instanceof Error ? e.message : 'Falha ao carregar histórico')
      })
      .finally(() => {
        if (alive) setLoadingCmp(false)
      })
    return () => {
      alive = false
    }
  }, [candidatoId])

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

  const candidatosTodos = useMemo(
    () => (payload ? listarCandidatos2026(payload) : []),
    [payload],
  )

  const cargos = useMemo(() => {
    const set = new Set(candidatosTodos.map((c) => c.cargo).filter(Boolean))
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [candidatosTodos])

  const candidatosDoCargo = useMemo(() => {
    if (!cargo) return candidatosTodos
    return candidatosTodos.filter((c) => c.cargo === cargo)
  }, [candidatosTodos, cargo])

  const candidato2026Obj = useMemo(
    () => candidatosTodos.find((c) => c.id === candidatoId) ?? null,
    [candidatoId, candidatosTodos],
  )

  const situacao2026 = useMemo(
    () =>
      candidato2026Obj
        ? formatarSituacaoEleitoral(candidato2026Obj.situacao, candidato2026Obj.nome)
        : null,
    [candidato2026Obj],
  )

  // Salvos & Recentes
  const queryId = candidato2026Obj
    ? `hist:${candidato2026Obj.cargo}:${candidato2026Obj.numero}`
    : ''

  const shareHref = candidato2026Obj
    ? `/app/evolucao?cargo=${encodeURIComponent(candidato2026Obj.cargo)}&numero=${encodeURIComponent(candidato2026Obj.numero)}`
    : '/app/evolucao'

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
    if (!userId || !candidato2026Obj || !queryId) return
    recordRecentConsultation(userId, {
      id: queryId,
      module: 'evolucao',
      title: nomeProprio(candidato2026Obj.nome),
      context: ['Histórico político', nomeProprio(candidato2026Obj.cargo)].join(' · '),
      href: shareHref,
      sq: candidato2026Obj.sq,
    })
  }, [candidato2026Obj, queryId, shareHref, userId])

  // Eleição anterior de referência (2022 prioritária; 2024 como fallback se 2022 ausente)
  const referenciaAnterior = useMemo<{
    ano: 2022 | 2024
    match: MatchAnoResumo
    mesmoCargo: boolean
    delta: number
    pct: number | null
  } | null>(() => {
    if (!comparar) return null
    const cand26 = comparar.candidato2026
    const cargo26Norm = normalizarCargoComparavel(cand26.cargo)

    const escolhido: { ano: 2022 | 2024; match: MatchAnoResumo } | null = comparar.match2022
      ? { ano: 2022, match: comparar.match2022 }
      : comparar.match2024
        ? { ano: 2024, match: comparar.match2024 }
        : null

    if (!escolhido) return null

    const votosAnt = escolhido.match.candidato.totalVotos
    const delta = cand26.totalVotos - votosAnt
    const mesmoCargo =
      normalizarCargoComparavel(escolhido.match.candidato.cargo) === cargo26Norm
    const pct = votosAnt > 0 ? (delta / votosAnt) * 100 : null

    return {
      ano: escolhido.ano,
      match: escolhido.match,
      mesmoCargo,
      delta,
      pct,
    }
  }, [comparar])

  // Resumo territorial de municípios (2022 -> 2026 ou 2024 -> 2026)
  const resumoTerritorial = useMemo(() => {
    if (!comparar || !referenciaAnterior) return null
    const usar2024 = referenciaAnterior.ano === 2024
    let aumento = 0
    let reducao = 0
    let igual = 0

    const linhas = comparar.municipios
      .map((m) => {
        const votosAnt = usar2024 ? m.votos2024 : m.votos2022
        const delta = usar2024 ? m.delta2024 : m.delta
        const pct = usar2024 ? m.pct2024 : m.pct
        return {
          codigo: m.codigo,
          nome: m.nome,
          votosAnt,
          votos2026: m.votos2026,
          delta,
          pct,
        }
      })
      .filter((m) => m.votosAnt > 0 || m.votos2026 > 0)

    for (const m of linhas) {
      if (m.delta > 0) aumento += 1
      else if (m.delta < 0) reducao += 1
      else igual += 1
    }

    return {
      anoBase: referenciaAnterior.ano,
      aumento,
      reducao,
      igual,
      linhas,
    }
  }, [comparar, referenciaAnterior])

  const municipiosFiltrados = useMemo(() => {
    if (!resumoTerritorial) return []
    const qNorm = normalizeSearchText(busca)

    const filtered = resumoTerritorial.linhas.filter((m) => {
      if (filtroVariacao === 'alta' && m.delta <= 0) return false
      if (filtroVariacao === 'queda' && m.delta >= 0) return false
      if (filtroVariacao === 'igual' && m.delta !== 0) return false
      if (qNorm && !normalizeSearchText(m.nome).includes(qNorm)) return false
      return true
    })

    const sorted = [...filtered]
    sorted.sort((a, b) => {
      switch (sortOption) {
        case 'nome-asc':
          return a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' })
        case 'nome-desc':
          return b.nome.localeCompare(a.nome, 'pt-BR', { sensitivity: 'base' })
        case 'delta-desc':
          return b.delta - a.delta || a.nome.localeCompare(b.nome, 'pt-BR')
        case 'delta-asc':
          return a.delta - b.delta || a.nome.localeCompare(b.nome, 'pt-BR')
        case 'votos2026-desc':
          return b.votos2026 - a.votos2026 || a.nome.localeCompare(b.nome, 'pt-BR')
      }
    })
    return sorted
  }, [busca, filtroVariacao, resumoTerritorial, sortOption])

  const visiveisMunicipios = municipiosFiltrados.slice(0, visiveis)
  const temMaisMunicipios = visiveisMunicipios.length < municipiosFiltrados.length
  const sortLabelAtual =
    SORT_OPTIONS.find((o) => o.value === sortOption)?.shortLabel ?? 'Nome (A–Z)'

  function handleToggleSave() {
    if (!userId || !candidato2026Obj || !queryId) return
    toggleSavedConsultation(userId, {
      id: queryId,
      module: 'evolucao',
      title: nomeProprio(candidato2026Obj.nome),
      context: ['Histórico político', nomeProprio(candidato2026Obj.cargo)].join(' · '),
      href: shareHref,
      sq: candidato2026Obj.sq,
    })
  }

  async function handleShare() {
    if (typeof window === 'undefined') return
    const url = `${window.location.origin}${shareHref}`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Histórico político · Cockpit Eleitoral', url })
      } else {
        await navigator.clipboard.writeText(url)
      }
      setShareFeedback(true)
      window.setTimeout(() => setShareFeedback(false), 2000)
    } catch {
      // Cancelado pelo usuário
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[1040px] space-y-3">
        <Skeleton className="h-8 w-52" />
        <HistoricoSkeleton />
      </div>
    )
  }

  if (erro || !payload) {
    return (
      <div className="mx-auto w-full max-w-[1040px]">
        <ErrorState
          title="Não foi possível carregar o histórico político"
          message={erro || 'Base de candidatos indisponível no momento.'}
          action={
            <Button variant="secondary" onClick={() => window.location.reload()}>
              Tentar novamente
            </Button>
          }
        />
      </div>
    )
  }

  const resultados2026Href = candidato2026Obj
    ? `/app/resultados?candidato=${encodeURIComponent(candidato2026Obj.nome)}&cargo=${encodeURIComponent(candidato2026Obj.cargo)}`
    : '/app/resultados'

  return (
    <>
    <div className="cx-enter mx-auto w-full max-w-[1040px] space-y-3.5 pb-6 md:pb-2">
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
          {userId && candidato2026Obj ? (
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

          {candidato2026Obj ? (
            <button
              type="button"
              onClick={() => void handleShare()}
              aria-label="Compartilhar histórico político"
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
            Histórico político
          </h1>
          <p className="mt-0.5 font-ui text-[14px] text-cx-slate sm:text-[15px]">
            Conheça a trajetória eleitoral do candidato.
          </p>
        </div>

        {candidato2026Obj ? (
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

      {/* Resumo compacto de filtros quando recolhido */}
      {candidato2026Obj && !filtrosAbertos ? (
        <Card padding="none" className="px-4 py-2.5 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-[14px] font-semibold leading-snug text-carbon">
                {nomeProprio(candidato2026Obj.nome)}
              </p>
              <p className="font-ui text-[12px] leading-snug text-cx-slate cx-tabular">
                {nomeProprio(candidato2026Obj.cargo)} · 2022–2026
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

      {/* Seleção de cargo e candidato (recolhe após escolha) */}
      {filtrosAbertos || !candidato2026Obj ? (
        <Card padding="md" className="space-y-3 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[15px] font-bold text-carbon">
              Selecionar candidato
            </h2>
            {candidato2026Obj ? (
              <button
                type="button"
                onClick={() => setFiltrosAbertos(false)}
                className="font-ui text-[13px] font-semibold text-gold-text hover:text-carbon"
              >
                Concluir
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="hist-cargo"
                className="mb-1 block font-ui text-[12px] font-medium text-cx-slate"
              >
                Cargo em 2026
              </label>
              <select
                id="hist-cargo"
                value={cargo}
                onChange={(e) => {
                  setCargo(e.target.value)
                }}
                className="h-[44px] w-full rounded-cx-input border border-mist bg-pure px-3 font-ui text-[14px] font-medium text-carbon outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
              >
                <option value="">Todos os cargos</option>
                {cargos.map((c) => (
                  <option key={c} value={c}>
                    {nomeProprio(c)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1 block font-ui text-[12px] font-medium text-cx-slate">
                Candidato
              </span>
              <button
                type="button"
                onClick={() => setPickerAberto(true)}
                className="flex h-[44px] w-full items-center justify-between gap-2 rounded-cx-input border border-mist bg-pure px-3 text-left font-ui text-[14px] font-medium text-carbon transition-colors hover:border-cx-slate/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <span className="truncate">
                  {candidato2026Obj
                    ? nomeProprio(candidato2026Obj.nome)
                    : 'Escolher candidato...'}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-cx-slate" aria-hidden="true" />
              </button>
            </div>
          </div>
        </Card>
      ) : null}

      {/* Estados de carregamento / erro / vazio */}
      {loadingCmp ? (
        <HistoricoSkeleton />
      ) : erroCmp ? (
        <ErrorState
          title="Não foi possível carregar o histórico"
          message={erroCmp}
          action={
            <Button
              variant="secondary"
              onClick={() => {
                const id = candidatoId
                setCandidatoId('')
                window.setTimeout(() => setCandidatoId(id), 0)
              }}
            >
              Tentar novamente
            </Button>
          }
        />
      ) : !candidato2026Obj || !comparar ? (
        <Card padding="lg" className="text-center">
          <History className="mx-auto mb-2.5 h-6 w-6 text-cx-slate" aria-hidden="true" />
          <p className="font-display text-[15px] font-semibold text-carbon">
            Selecione um candidato
          </p>
          <p className="mt-1 font-ui text-[13.5px] text-cx-slate">
            Acompanhe a linha do tempo de candidaturas e a evolução da votação entre 2022, 2024 e 2026.
          </p>
        </Card>
      ) : (
        <>
          {/* 3. Card único escuro de identidade do candidato */}
          <section
            aria-label={`Identidade política de ${nomeProprio(comparar.candidato2026.nome)}`}
            className="relative overflow-hidden rounded-[18px] bg-carbon p-4 text-pure shadow-[0_10px_28px_-14px_rgba(24,25,27,0.45)] sm:px-5 sm:py-4"
          >
            <CompactDarkBackdrop />
            <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <CandidatoAvatar
                  nome={comparar.candidato2026.nome}
                  sq={comparar.candidato2026.sq}
                  size="md"
                  className="shrink-0 ring-1 ring-white/15"
                />
                <div className="min-w-0">
                  <p className="font-display text-[18px] font-bold leading-snug text-pure">
                    {nomeProprio(comparar.candidato2026.urna || comparar.candidato2026.nome)}
                  </p>
                  <p className="mt-0.5 font-ui text-[12.5px] text-cx-dark-muted cx-tabular">
                    {[
                      comparar.candidato2026.partido,
                      `Nº ${comparar.candidato2026.numero}`,
                      nomeProprio(comparar.candidato2026.cargo),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </div>

              <div className="flex items-baseline justify-between border-t border-white/[0.08] pt-2.5 sm:block sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 sm:text-right">
                <p className="font-display text-[24px] font-bold leading-none text-gold cx-tabular sm:text-[26px]">
                  {formatarVotos2026(comparar.candidato2026.totalVotos)}
                </p>
                <p className="mt-1 font-ui text-[11.5px] text-cx-dark-muted cx-tabular">
                  votos em 2026
                  {referenciaAnterior &&
                  referenciaAnterior.mesmoCargo &&
                  referenciaAnterior.pct !== null
                    ? ` · ${formatarDeltaPct(referenciaAnterior.pct)} vs ${referenciaAnterior.ano}`
                    : ''}
                </p>
              </div>
            </div>
          </section>

          {/* 4. Trajetória eleitoral (Linha do tempo vertical — protagonista) */}
          <Card padding="md" className="sm:p-5">
            <h2 className="mb-3.5 font-display text-[17px] font-bold tracking-[-0.02em] text-carbon">
              Trajetória eleitoral
            </h2>

            <ol className="relative space-y-4 pl-6 before:absolute before:bottom-3 before:left-[7px] before:top-3 before:w-[1.5px] before:bg-mist">
              {/* 2026 (Mais recente — destaque dourado) */}
              <li className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-6 top-1.5 flex h-[16px] w-[16px] items-center justify-center rounded-full border-2 border-gold bg-gold-soft"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                </span>

                <Link
                  href={resultados2026Href}
                  className="group flex items-start justify-between gap-3 rounded-[12px] p-1.5 -m-1.5 transition-colors hover:bg-cloud/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex rounded-full bg-gold-soft px-2.5 py-0.5 font-display text-[12px] font-bold text-gold-text cx-tabular">
                        2026
                      </span>
                      <span className="font-display text-[15px] font-bold text-carbon">
                        {nomeProprio(comparar.candidato2026.cargo)}
                      </span>
                    </div>
                    <p className="mt-1 font-ui text-[13px] text-cx-slate cx-tabular">
                      {[
                        comparar.candidato2026.partido,
                        `Nº ${comparar.candidato2026.numero}`,
                        `${formatarVotos2026(comparar.candidato2026.totalVotos)} votos`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                    {situacao2026 ? (
                      <span
                        className={[
                          'inline-flex rounded-full border px-2.5 py-0.5 font-ui text-[11.5px] font-semibold',
                          badgeSituacaoClasses(situacao2026.tom),
                        ].join(' ')}
                      >
                        {situacao2026.rotulo}
                      </span>
                    ) : null}
                    <ChevronRight
                      className="h-4 w-4 text-cx-slate/65 transition-transform duration-cx-micro group-hover:translate-x-0.5 group-hover:text-carbon"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </li>

              {/* 2024 */}
              <li className="relative">
                <span
                  aria-hidden="true"
                  className={[
                    'absolute -left-6 top-1.5 h-[14px] w-[14px] translate-x-[1px] rounded-full border-2',
                    comparar.match2024
                      ? 'border-cx-slate bg-pure'
                      : 'border-mist bg-cloud',
                  ].join(' ')}
                />
                {comparar.match2024 ? (
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex rounded-full bg-cloud px-2.5 py-0.5 font-display text-[12px] font-bold text-cx-slate cx-tabular">
                        2024
                      </span>
                      <span className="font-display text-[15px] font-semibold text-carbon">
                        {nomeProprio(comparar.match2024.candidato.cargo)}
                      </span>
                    </div>
                    <p className="mt-1 font-ui text-[13px] text-cx-slate cx-tabular">
                      {[
                        siglaPartidoPorNumero(comparar.match2024.candidato.numero, 2024),
                        `Nº ${comparar.match2024.candidato.numero}`,
                        `${formatarVotos2026(comparar.match2024.candidato.totalVotos)} votos`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                ) : (
                  <p className="font-ui text-[13px] text-cx-slate">
                    <span className="font-semibold text-carbon/70 cx-tabular">2024</span> · Não foi localizada candidatura em 2024.
                  </p>
                )}
              </li>

              {/* 2022 */}
              <li className="relative">
                <span
                  aria-hidden="true"
                  className={[
                    'absolute -left-6 top-1.5 h-[14px] w-[14px] translate-x-[1px] rounded-full border-2',
                    comparar.match2022
                      ? 'border-cx-slate bg-pure'
                      : 'border-mist bg-cloud',
                  ].join(' ')}
                />
                {comparar.match2022 ? (
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex rounded-full bg-cloud px-2.5 py-0.5 font-display text-[12px] font-bold text-cx-slate cx-tabular">
                        2022
                      </span>
                      <span className="font-display text-[15px] font-semibold text-carbon">
                        {nomeProprio(comparar.match2022.candidato.cargo)}
                      </span>
                    </div>
                    <p className="mt-1 font-ui text-[13px] text-cx-slate cx-tabular">
                      {[
                        siglaPartidoPorNumero(comparar.match2022.candidato.numero, 2022),
                        `Nº ${comparar.match2022.candidato.numero}`,
                        `${formatarVotos2026(comparar.match2022.candidato.totalVotos)} votos`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                ) : (
                  <p className="font-ui text-[13px] text-cx-slate">
                    <span className="font-semibold text-carbon/70 cx-tabular">2022</span> · Não foi localizada candidatura em 2022.
                  </p>
                )}
              </li>
            </ol>
          </Card>

          {/* 5. Evolução da votação (compacta, sem texto redundante) */}
          {referenciaAnterior ? (
            <Card padding="md" className="space-y-3 sm:p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-[16px] font-bold tracking-[-0.015em] text-carbon">
                  Evolução da votação
                </h2>
                <span className="font-ui text-[12px] font-medium text-cx-slate cx-tabular">
                  {referenciaAnterior.ano} → 2026
                </span>
              </div>

              {!referenciaAnterior.mesmoCargo ? (
                <p className="font-ui text-[12.5px] leading-snug text-cx-slate">
                  Cargos distintos entre {referenciaAnterior.ano} e 2026 (comparação apenas informativa).
                </p>
              ) : null}

              {/* Barras comparativas: cinza (anterior) e amarelo institucional (2026) */}
              {(() => {
                const vAnt = referenciaAnterior.match.candidato.totalVotos
                const v26 = comparar.candidato2026.totalVotos
                const maxV = Math.max(vAnt, v26, 1)
                return (
                  <div className="space-y-2.5">
                    <div>
                      <div className="mb-1 flex items-baseline justify-between font-ui text-[12.5px] cx-tabular">
                        <span className="font-medium text-cx-slate">
                          {referenciaAnterior.ano} ·{' '}
                          {nomeProprio(referenciaAnterior.match.candidato.cargo)}
                        </span>
                        <span className="font-semibold text-carbon">
                          {formatarVotos2026(vAnt)} votos
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-cloud">
                        <div
                          className="h-full rounded-full bg-cx-slate/45"
                          style={{ width: `${(vAnt / maxV) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex items-baseline justify-between font-ui text-[12.5px] cx-tabular">
                        <span className="font-medium text-carbon">
                          2026 · {nomeProprio(comparar.candidato2026.cargo)}
                        </span>
                        <span className="font-bold text-carbon">
                          {formatarVotos2026(v26)} votos
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-cloud">
                        <div
                          className="h-full rounded-full bg-gold"
                          style={{ width: `${(v26 / maxV) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )
              })()}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-mist/70 pt-2.5 font-ui text-[12.5px] cx-tabular">
                <span className="text-cx-slate">Diferença</span>
                <span className="font-bold text-carbon">
                  {formatarDeltaVotos(referenciaAnterior.delta)} votos
                  {referenciaAnterior.mesmoCargo && referenciaAnterior.pct !== null
                    ? ` (${formatarDeltaPct(referenciaAnterior.pct)})`
                    : ''}
                </span>
              </div>
            </Card>
          ) : null}

          {/* 6. Evolução por município */}
          {resumoTerritorial ? (
            <section aria-labelledby="hist-municipios-heading" className="space-y-2.5 pt-0.5">
              {/* Bloco único simplificado: 3 números diretos + barra segmentada */}
              <Card padding="md" className="space-y-3 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2
                    id="hist-municipios-heading"
                    className="font-display text-[16px] font-bold tracking-[-0.015em] text-carbon"
                  >
                    Evolução por município
                  </h2>
                  <span className="font-ui text-[12px] font-medium text-cx-slate cx-tabular">
                    {resumoTerritorial.anoBase} → 2026 ·{' '}
                    {formatarVotos2026(resumoTerritorial.linhas.length)} municípios comparados
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="flex items-center gap-1 font-ui text-[11.5px] font-medium text-semantic-success">
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Aumento</span>
                    </div>
                    <p className="mt-0.5 font-display text-[20px] font-bold text-carbon cx-tabular">
                      {formatarVotos2026(resumoTerritorial.aumento)}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-1 font-ui text-[11.5px] font-medium text-semantic-error">
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Redução</span>
                    </div>
                    <p className="mt-0.5 font-display text-[20px] font-bold text-carbon cx-tabular">
                      {formatarVotos2026(resumoTerritorial.reducao)}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-1 font-ui text-[11.5px] font-medium text-cx-slate">
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sem alteração</span>
                    </div>
                    <p className="mt-0.5 font-display text-[20px] font-bold text-carbon cx-tabular">
                      {formatarVotos2026(resumoTerritorial.igual)}
                    </p>
                  </div>
                </div>

                {/* Barra proporcional segmentada em verde, vermelho e cinza */}
                {resumoTerritorial.linhas.length > 0 ? (
                  <div
                    className="flex h-2 w-full overflow-hidden rounded-full bg-cloud"
                    role="img"
                    aria-label={`${resumoTerritorial.aumento} municípios com aumento, ${resumoTerritorial.reducao} com redução e ${resumoTerritorial.igual} sem alteração`}
                  >
                    {resumoTerritorial.aumento > 0 ? (
                      <div
                        className="h-full bg-semantic-success"
                        style={{
                          width: `${(resumoTerritorial.aumento / resumoTerritorial.linhas.length) * 100}%`,
                        }}
                      />
                    ) : null}
                    {resumoTerritorial.reducao > 0 ? (
                      <div
                        className="h-full bg-semantic-error"
                        style={{
                          width: `${(resumoTerritorial.reducao / resumoTerritorial.linhas.length) * 100}%`,
                        }}
                      />
                    ) : null}
                    {resumoTerritorial.igual > 0 ? (
                      <div
                        className="h-full bg-cx-slate/40"
                        style={{
                          width: `${(resumoTerritorial.igual / resumoTerritorial.linhas.length) * 100}%`,
                        }}
                      />
                    ) : null}
                  </div>
                ) : null}
              </Card>

              {/* Busca + botão compacto de ordenação */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-cx-slate"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={busca}
                    onChange={(e) => {
                      setBusca(e.target.value)
                      setVisiveis(PAGE_SIZE)
                    }}
                    placeholder="Buscar município..."
                    aria-label="Buscar município"
                    className="min-h-[44px] w-full rounded-cx-input border border-mist bg-pure py-2 pl-10 pr-9 font-ui text-[14.5px] text-carbon placeholder:text-cx-slate outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
                  />
                  {busca.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setBusca('')
                        setVisiveis(PAGE_SIZE)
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
                    'relative inline-flex h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-cx-input border bg-pure px-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                    sortOption !== 'nome-asc'
                      ? 'border-gold/60 text-gold-text'
                      : 'border-mist text-carbon hover:border-cx-slate/40',
                  ].join(' ')}
                >
                  <SlidersHorizontal className="h-[16px] w-[16px]" aria-hidden="true" />
                  <span className="font-ui text-[12.5px] font-semibold">
                    {sortLabelAtual}
                  </span>
                </button>
              </div>

              {/* Filtro por situação da variação */}
              <div
                role="group"
                aria-label="Filtrar municípios por variação"
                className="grid grid-cols-4 rounded-[12px] border border-mist bg-pure p-1 sm:inline-grid sm:w-auto"
              >
                {VARIACAO_FILTERS.map((f) => {
                  const active = filtroVariacao === f.value
                  return (
                    <button
                      key={f.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setFiltroVariacao(f.value)
                        setVisiveis(PAGE_SIZE)
                      }}
                      className={[
                        'min-h-[36px] rounded-[9px] px-2 font-ui text-[12.5px] transition-colors sm:px-3',
                        active
                          ? 'bg-carbon font-semibold text-pure'
                          : 'font-medium text-cx-slate hover:text-carbon',
                      ].join(' ')}
                    >
                      {f.label}
                    </button>
                  )
                })}
              </div>

              {/* Lista detalhada de municípios */}
              <Card padding="none" className="overflow-hidden">
                {visiveisMunicipios.length === 0 ? (
                  <div className="px-5 py-10 text-center">
                    <MapPin className="mx-auto mb-2 h-5 w-5 text-cx-slate" aria-hidden="true" />
                    <p className="font-ui text-[14px] font-medium text-carbon">
                      Nenhum município encontrado para este filtro.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-mist/75">
                    {visiveisMunicipios.map((m) => {
                      const deltaClass =
                        m.delta > 0
                          ? 'text-semantic-success'
                          : m.delta < 0
                            ? 'text-semantic-error'
                            : 'text-cx-slate'
                      return (
                        <li
                          key={m.codigo}
                          className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"
                        >
                          <div className="min-w-0">
                            <p className="font-display text-[14.5px] font-semibold leading-snug text-carbon">
                              {formatarNomeTerritorio(m.nome)}
                            </p>
                            <p className="mt-0.5 font-ui text-[12.5px] text-cx-slate cx-tabular">
                              {resumoTerritorial.anoBase}: {formatarVotos2026(m.votosAnt)} → 2026:{' '}
                              <span className="font-semibold text-carbon">
                                {formatarVotos2026(m.votos2026)}
                              </span>
                            </p>
                          </div>

                          <div className="shrink-0 text-right cx-tabular">
                            <p className={`font-display text-[14.5px] font-bold ${deltaClass}`}>
                              {formatarDeltaVotos(m.delta)}
                            </p>
                            <p className="font-ui text-[11.5px] text-cx-slate">
                              {m.votosAnt > 0 && m.pct !== null
                                ? formatarDeltaPct(m.pct)
                                : m.votosAnt === 0 && m.votos2026 > 0
                                  ? 'Novo'
                                  : '—'}
                            </p>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}

                {visiveisMunicipios.length > 0 ? (
                  <div className="border-t border-mist/80 bg-pure px-4 py-3 sm:px-5">
                    <div className="flex flex-col items-center gap-2.5 sm:flex-row sm:justify-between">
                      <p className="font-ui text-[12.5px] text-cx-slate cx-tabular">
                        Exibindo {formatarVotos2026(visiveisMunicipios.length)} de{' '}
                        {formatarVotos2026(municipiosFiltrados.length)}
                      </p>
                      {temMaisMunicipios ? (
                        <Button
                          variant="secondary"
                          onClick={() => setVisiveis((n) => n + PAGE_SIZE)}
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
        </>
      )}

      {/* Bottom Sheet de seleção de candidato (reutilizado de Resultados) */}
      </div>
      <CandidatePickerSheet
        open={pickerAberto}
        candidatos={candidatosDoCargo}
        selectedId={candidatoId}
        cargoContexto={cargo || 'Todos os cargos'}
        onClose={() => setPickerAberto(false)}
        onSelect={(id) => {
          setCandidatoId(id)
          setPickerAberto(false)
          setFiltrosAbertos(false)
        }}
      />

      {/* Bottom Sheet de ordenação de municípios */}
      {sortSheetOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="hist-sort-sheet-title"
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
                id="hist-sort-sheet-title"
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
                const active = sortOption === option.value
                return (
                  <li key={option.value}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        setSortOption(option.value)
                        setVisiveis(PAGE_SIZE)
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
