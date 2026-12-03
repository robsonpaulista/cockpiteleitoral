'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  ChevronRight,
  Clock,
  History,
  Landmark,
  Loader2,
  MapPin,
  Search,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react'
import { CandidatoAvatar } from '@/components/candidato-avatar'
import { Card, Skeleton } from '@/components/ui'
import { nomeProprio } from '@/lib/comparativo-ui'
import { formatarNomeTerritorio } from '@/lib/resultados-format'
import {
  resolveCandidatosSqById,
  searchGlobalElectoralData,
  type GlobalSearchGroupedResult,
  type GlobalSearchItem,
} from '@/lib/services/busca-global-service'
import {
  clearRecentConsultations,
  getRecentConsultations,
  recordRecentConsultation,
  removeRecentConsultation,
  subscribeUserActivity,
  type UserConsultationRecord,
} from '@/lib/services/user-activity-store'

interface ExplorarViewProps {
  userId: string
}

const EXPLORE_SUBJECTS = [
  {
    id: 'candidatos',
    title: 'Candidatos',
    description: 'Resultados e trajetória eleitoral',
    href: '/app/resultados',
    icon: UsersRound,
  },
  {
    id: 'municipios',
    title: 'Municípios',
    description: 'Cenário eleitoral por cidade',
    href: '/app/cidade',
    icon: MapPin,
  },
  {
    id: 'comparativos',
    title: 'Comparativos',
    description: 'Compare resultados eleitorais',
    href: '/app/comparativos',
    icon: ArrowLeftRight,
  },
  {
    id: 'historico',
    title: 'Histórico eleitoral',
    description: 'Trajetória ao longo das eleições',
    href: '/app/evolucao',
    icon: History,
  },
  {
    id: 'partidos',
    title: 'Partidos',
    description: 'Resultados e representação eleitoral',
    href: '/app/cidade',
    icon: Landmark,
  },
] as const

export function ExplorarView({ userId }: ExplorarViewProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const inputRef = useRef<HTMLInputElement>(null)

  const initialQuery = searchParams.get('q') ?? ''
  const shouldFocus = searchParams.get('focus') === '1'

  const [query, setQuery] = useState<string>(initialQuery)
  const [searching, setSearching] = useState<boolean>(false)
  const [searchError, setSearchError] = useState<boolean>(false)
  const [results, setResults] = useState<GlobalSearchGroupedResult | null>(null)
  const [recent, setRecent] = useState<UserConsultationRecord[]>([])
  const [sqById, setSqById] = useState<Record<string, string>>({})
  const [candidatoAcoes, setCandidatoAcoes] = useState<GlobalSearchItem | null>(null)

  // Foco automático quando acionado pela busca da Home
  useEffect(() => {
    if (shouldFocus) {
      inputRef.current?.focus()
    }
  }, [shouldFocus])

  // Carrega e assina buscas/consultas recentes
  useEffect(() => {
    const sync = () => setRecent(getRecentConsultations(userId))
    sync()
    return subscribeUserActivity(sync)
  }, [userId])

  useEffect(() => {
    const precisaResolver = recent.some(
      (item) => item.id.startsWith('cand:') && !item.sq && !sqById[item.id],
    )
    if (!precisaResolver) return
    let cancelled = false
    void resolveCandidatosSqById().then((map) => {
      if (!cancelled) setSqById(map)
    })
    return () => {
      cancelled = true
    }
  }, [recent, sqById])

  // Busca universal com debounce de 260 ms
  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setResults(null)
      setSearching(false)
      setSearchError(false)
      return
    }

    let cancelled = false
    setSearching(true)
    setSearchError(false)

    const timer = window.setTimeout(() => {
      void searchGlobalElectoralData(trimmed, 8)
        .then((data) => {
          if (!cancelled) setResults(data)
        })
        .catch(() => {
          if (!cancelled) {
            setResults(null)
            setSearchError(true)
          }
        })
        .finally(() => {
          if (!cancelled) setSearching(false)
        })
    }, 260)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [query])

  // Bloqueio de scroll no bottom sheet de ações do candidato
  useEffect(() => {
    if (!candidatoAcoes) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setCandidatoAcoes(null)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [candidatoAcoes])

  function handleSelectResultado(item: GlobalSearchItem) {
    if (item.category === 'candidato') {
      setCandidatoAcoes(item)
      return
    }
    recordRecentConsultation(userId, {
      id: item.id,
      module: item.moduleKey,
      title: item.category === 'cidade' ? formatarNomeTerritorio(item.title) : item.title,
      context: item.subtitle,
      href: item.href,
      sq: item.sq,
    })
    router.push(item.href)
  }

  function navegarParaCandidato(item: GlobalSearchItem, destino: 'resultados' | 'historico') {
    const href =
      destino === 'resultados'
        ? item.href
        : `/app/evolucao?cargo=${encodeURIComponent(item.cargo || '')}&numero=${encodeURIComponent(item.numero || '')}`

    recordRecentConsultation(userId, {
      id: item.id,
      module: destino === 'resultados' ? 'resultados' : 'evolucao',
      title: nomeProprio(item.title),
      context: item.subtitle,
      href,
      sq: item.sq,
    })
    setCandidatoAcoes(null)
    router.push(href)
  }

  const trimmed = query.trim()
  const emPesquisa = trimmed.length >= 2
  const visibleRecent = recent.slice(0, 5)

  return (
    <>
      <div className="cx-enter mx-auto w-full max-w-[920px] space-y-5 pb-6 md:pb-2">
        {/* 4.1 Header padrão da Home (mobile) */}
        <header className="flex items-center justify-between gap-3 md:hidden">
          <Link
            href="/app"
            className="inline-flex items-center gap-2.5 rounded-cx-input py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <span className="inline-flex h-[22px] items-end gap-[3px]" aria-hidden="true">
              <span className="h-[10px] w-[4.5px] rounded-[2px] bg-gold" />
              <span className="h-[15px] w-[4.5px] rounded-[2px] bg-gold" />
              <span className="h-[22px] w-[4.5px] rounded-[2px] bg-gold" />
            </span>
            <span className="font-display text-[15px] font-bold uppercase tracking-[0.03em] text-carbon">
              Cockpit Eleitoral
            </span>
          </Link>

          <Link
            href="/app/conta"
            aria-label="Acessar minha conta"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-carbon text-pure transition-transform duration-cx-press hover:bg-carbon/90 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <UserRound className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>
        </header>

        {/* 4.2 Apresentação compacta */}
        <div>
          <h1 className="font-display text-[26px] font-bold leading-[1.15] tracking-[-0.03em] text-carbon sm:text-[30px]">
            O que você quer explorar?
          </h1>
          <p className="mt-1 font-ui text-[14.5px] text-cx-slate sm:text-[15px]">
            Encontre informações eleitorais em um só lugar.
          </p>
        </div>

        {/* 4.3 Busca universal em destaque */}
        <div className="relative" data-demo-target="explorar-search">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-[19px] w-[19px] -translate-y-1/2 text-cx-slate"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar candidato, cidade ou partido"
            aria-label="Buscar candidato, cidade ou partido"
            className="min-h-[50px] w-full rounded-full border border-mist bg-pure py-2.5 pl-11 pr-11 font-ui text-[15px] text-carbon placeholder:text-cx-slate shadow-[0_2px_10px_rgba(24,25,27,0.04)] outline-none transition-[border-color,box-shadow] duration-cx-micro focus:border-gold focus:ring-2 focus:ring-gold/25"
          />
          {searching ? (
            <Loader2
              className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-cx-slate"
              aria-hidden="true"
            />
          ) : query.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-cx-slate hover:bg-cloud hover:text-carbon"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* 5. Resultados durante a pesquisa OU 4.4/4.5 Estado inicial */}
        {emPesquisa ? (
          <div className="space-y-4">
            {searching && !results ? (
              <Card padding="none" className="divide-y divide-mist/70 overflow-hidden">
                <div className="flex items-center gap-3 px-4 py-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-52" />
                  </div>
                </div>
                <div className="flex items-center gap-3 px-4 py-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-44" />
                  </div>
                </div>
              </Card>
            ) : searchError ? (
              <Card padding="md" className="text-center">
                <p className="font-display text-[15px] font-semibold text-carbon">
                  Não foi possível concluir a pesquisa
                </p>
                <p className="mt-1 font-ui text-[13.5px] text-cx-slate">
                  Verifique sua conexão e tente novamente em instantes.
                </p>
              </Card>
            ) : results &&
              results.candidatos.length === 0 &&
              results.cidades.length === 0 &&
              results.partidos.length === 0 ? (
              <Card padding="lg" className="text-center">
                <Search className="mx-auto mb-2.5 h-5 w-5 text-cx-slate" aria-hidden="true" />
                <p className="font-display text-[15.5px] font-semibold text-carbon">
                  Nenhum resultado encontrado
                </p>
                <p className="mt-1 font-ui text-[13.5px] text-cx-slate">
                  Tente outro nome, número, município ou partido.
                </p>
              </Card>
            ) : results ? (
              <>
                {results.candidatos.length > 0 ? (
                  <section aria-labelledby="res-candidatos-heading" className="space-y-2">
                    <h2
                      id="res-candidatos-heading"
                      className="font-display text-[14px] font-bold uppercase tracking-[0.04em] text-cx-slate"
                    >
                      Candidatos
                    </h2>
                    <Card padding="none" className="overflow-hidden">
                      <ul className="divide-y divide-mist/75">
                        {results.candidatos.map((item) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => handleSelectResultado(item)}
                              className="group flex min-h-[64px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-cloud/60 active:bg-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
                            >
                              <CandidatoAvatar
                                nome={item.title}
                                sq={item.sq}
                                size="sm"
                                className="h-10 w-10 shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-display text-[15px] font-semibold text-carbon">
                                  {nomeProprio(item.title)}
                                </p>
                                <p className="mt-0.5 truncate font-ui text-[12.5px] text-cx-slate cx-tabular">
                                  {item.subtitle} · 2026
                                </p>
                              </div>
                              <ChevronRight
                                className="h-4 w-4 shrink-0 text-cx-slate/70 transition-transform duration-cx-micro group-hover:translate-x-0.5 group-hover:text-carbon"
                                aria-hidden="true"
                              />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  </section>
                ) : null}

                {results.cidades.length > 0 ? (
                  <section aria-labelledby="res-municipios-heading" className="space-y-2">
                    <h2
                      id="res-municipios-heading"
                      className="font-display text-[14px] font-bold uppercase tracking-[0.04em] text-cx-slate"
                    >
                      Municípios
                    </h2>
                    <Card padding="none" className="overflow-hidden">
                      <ul className="divide-y divide-mist/75">
                        {results.cidades.map((item) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => handleSelectResultado(item)}
                              className="group flex min-h-[58px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-cloud/60 active:bg-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
                            >
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gold-soft text-gold-text">
                                <MapPin className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-display text-[15px] font-semibold text-carbon">
                                  {formatarNomeTerritorio(item.title)} – PI
                                </p>
                                <p className="mt-0.5 truncate font-ui text-[12.5px] text-cx-slate">
                                  Painel por cidade
                                </p>
                              </div>
                              <ChevronRight
                                className="h-4 w-4 shrink-0 text-cx-slate/70 transition-transform duration-cx-micro group-hover:translate-x-0.5 group-hover:text-carbon"
                                aria-hidden="true"
                              />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  </section>
                ) : null}

                {results.partidos.length > 0 ? (
                  <section aria-labelledby="res-partidos-heading" className="space-y-2">
                    <h2
                      id="res-partidos-heading"
                      className="font-display text-[14px] font-bold uppercase tracking-[0.04em] text-cx-slate"
                    >
                      Partidos
                    </h2>
                    <Card padding="none" className="overflow-hidden">
                      <ul className="divide-y divide-mist/75">
                        {results.partidos.map((item) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => handleSelectResultado(item)}
                              className="group flex min-h-[58px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-cloud/60 active:bg-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
                            >
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gold-soft text-gold-text">
                                <Landmark className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-display text-[15px] font-semibold text-carbon">
                                  {item.title}
                                </p>
                                <p className="mt-0.5 truncate font-ui text-[12.5px] text-cx-slate">
                                  {item.subtitle}
                                </p>
                              </div>
                              <ChevronRight
                                className="h-4 w-4 shrink-0 text-cx-slate/70 transition-transform duration-cx-micro group-hover:translate-x-0.5 group-hover:text-carbon"
                                aria-hidden="true"
                              />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  </section>
                ) : null}
              </>
            ) : null}
          </div>
        ) : (
          <>
            {/* 4.4 Explore por assunto (único card branco agrupado) */}
            <section
              aria-labelledby="explorar-assuntos-heading"
              data-demo-target="explorar-assuntos"
              className="space-y-2.5"
            >
              <h2
                id="explorar-assuntos-heading"
                className="font-display text-[17px] font-bold tracking-[-0.015em] text-carbon"
              >
                Explore por assunto
              </h2>

              <Card padding="none" className="overflow-hidden">
                <ul className="divide-y divide-mist/75">
                  {EXPLORE_SUBJECTS.map((subject) => {
                    const Icon = subject.icon
                    return (
                      <li key={subject.id}>
                        <Link
                          href={subject.href}
                          className="group flex min-h-[62px] items-center gap-3.5 px-4 py-3 transition-colors duration-cx-press hover:bg-cloud/55 active:bg-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-gold-soft text-gold-text">
                            <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-display text-[15px] font-semibold leading-snug text-carbon">
                              {subject.title}
                            </span>
                            <span className="mt-0.5 block truncate font-ui text-[13px] text-cx-slate">
                              {subject.description}
                            </span>
                          </span>
                          <ChevronRight
                            className="h-[18px] w-[18px] shrink-0 text-cx-slate/70 transition-transform duration-cx-micro group-hover:translate-x-0.5 group-hover:text-carbon"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </Card>
            </section>

            {/* 4.5 Buscas recentes */}
            <section id="recentes" aria-labelledby="explorar-recentes-heading" className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="explorar-recentes-heading"
                  className="font-display text-[17px] font-bold tracking-[-0.015em] text-carbon"
                >
                  Buscas recentes
                </h2>
                {visibleRecent.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => clearRecentConsultations(userId)}
                    className="font-ui text-[13px] font-semibold text-cx-slate transition-colors hover:text-carbon focus-visible:outline-none focus-visible:underline"
                  >
                    Limpar
                  </button>
                ) : null}
              </div>

              {visibleRecent.length === 0 ? (
                <Card padding="none" className="flex items-center gap-3 px-4 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cloud text-cx-slate">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="font-ui text-[13.5px] text-cx-slate">
                    Suas buscas recentes aparecerão aqui.
                  </p>
                </Card>
              ) : (
                <Card padding="none" className="overflow-hidden">
                  <ul className="divide-y divide-mist/75">
                    {visibleRecent.map((item) => {
                      const isCandidato = item.id.startsWith('cand:') || Boolean(item.sq)
                      const sq = item.sq ?? sqById[item.id]
                      return (
                        <li key={item.id} className="flex items-center">
                          <Link
                            href={item.href}
                            className="group flex min-h-[60px] min-w-0 flex-1 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-cloud/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
                          >
                            {isCandidato ? (
                              <CandidatoAvatar
                                nome={item.title}
                                sq={sq}
                                size="sm"
                                className="h-9 w-9 shrink-0"
                              />
                            ) : (
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cloud text-cx-slate">
                                <History className="h-4 w-4" aria-hidden="true" />
                              </span>
                            )}
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-display text-[14.5px] font-semibold text-carbon">
                                {item.title}
                              </span>
                              <span className="mt-0.5 block truncate font-ui text-[12.5px] text-cx-slate">
                                {item.context}
                              </span>
                            </span>
                            <ChevronRight
                              className="h-4 w-4 shrink-0 text-cx-slate/65"
                              aria-hidden="true"
                            />
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeRecentConsultation(userId, item.id)}
                            aria-label={`Remover ${item.title} das buscas recentes`}
                            className="mr-2 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-cx-slate/70 hover:bg-cloud hover:text-carbon"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </Card>
              )}
            </section>
          </>
        )}
      </div>

      {/* Bottom Sheet: Ações contextuais ao selecionar um candidato na busca */}
      {candidatoAcoes ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="explorar-cand-sheet-title"
          className="fixed inset-0 z-[60] flex items-end justify-center bg-carbon/50 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCandidatoAcoes(null)
          }}
        >
          <div
            className="cx-enter w-full max-w-[440px] rounded-t-[24px] bg-pure p-5 shadow-[0_-12px_36px_rgba(24,25,27,0.25)] sm:rounded-[20px]"
            style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
          >
            <div className="mb-3 flex justify-center sm:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-mist" />
            </div>

            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <CandidatoAvatar
                  nome={candidatoAcoes.title}
                  sq={candidatoAcoes.sq}
                  size="md"
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <h3
                    id="explorar-cand-sheet-title"
                    className="font-display text-[17px] font-bold leading-snug text-carbon"
                  >
                    {nomeProprio(candidatoAcoes.title)}
                  </h3>
                  <p className="mt-0.5 font-ui text-[12.5px] text-cx-slate cx-tabular">
                    {candidatoAcoes.subtitle} · 2026
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCandidatoAcoes(null)}
                aria-label="Fechar opções do candidato"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-cx-slate hover:bg-cloud hover:text-carbon"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => navegarParaCandidato(candidatoAcoes, 'resultados')}
                className="flex min-h-[48px] w-full items-center justify-between rounded-[12px] bg-carbon px-4 font-ui text-[14px] font-semibold text-pure transition-colors hover:bg-carbon/90"
              >
                <span>Resultados eleitorais, mapa e ranking</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => navegarParaCandidato(candidatoAcoes, 'historico')}
                className="flex min-h-[48px] w-full items-center justify-between rounded-[12px] border border-mist bg-pure px-4 font-ui text-[14px] font-semibold text-carbon transition-colors hover:bg-cloud"
              >
                <span>Histórico político (2022–2026)</span>
                <ChevronRight className="h-4 w-4 text-cx-slate" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
