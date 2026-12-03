'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  ArrowLeftRight,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  Clock,
  History,
  MapPin,
  Presentation,
  UserRound,
} from 'lucide-react'
import { CandidatoAvatar } from '@/components/candidato-avatar'
import { startCockpitDemo } from '@/components/demo/demo-steps'
import { resolveCandidatosSqById } from '@/lib/services/busca-global-service'
import {
  getRecentConsultations,
  recordRecentConsultation,
  subscribeUserActivity,
  type ActivityModule,
  type UserConsultationRecord,
} from '@/lib/services/user-activity-store'
import { GlobalSearchBar } from './global-search-bar'
import { Cenario2026Card } from './cenario-2026-card'

interface HomeExperienceProps {
  userId: string
  email?: string | null
}

const HOME_ANIMATED_KEY = 'cx_home_entered_v1'

const QUICK_SHORTCUTS = [
  {
    id: 'resultados',
    label: 'Resultados',
    href: '/app/resultados',
    icon: ChartNoAxesColumnIncreasing,
    highlighted: true,
    context: 'Resultados eleitorais por território',
    module: 'resultados' as const,
  },
  {
    id: 'comparativos',
    label: 'Comparar',
    href: '/app/comparativos',
    icon: ArrowLeftRight,
    highlighted: false,
    context: 'Comparativo de candidatos seção a seção',
    module: 'comparativos' as const,
  },
  {
    id: 'evolucao',
    label: 'Histórico',
    href: '/app/evolucao',
    icon: History,
    highlighted: false,
    context: 'Evolução eleitoral 2022–2026',
    module: 'evolucao' as const,
  },
  {
    id: 'cidade',
    label: 'Cidades',
    href: '/app/cidade',
    icon: MapPin,
    highlighted: false,
    context: 'Painel político por município',
    module: 'cidade' as const,
  },
] as const

function ModuleActivityIcon({ module }: { module: ActivityModule }) {
  if (module === 'comparativos') {
    return <ArrowLeftRight className="h-[18px] w-[18px]" aria-hidden="true" />
  }
  if (module === 'evolucao') {
    return <History className="h-[18px] w-[18px]" aria-hidden="true" />
  }
  if (module === 'cidade') {
    return <MapPin className="h-[18px] w-[18px]" aria-hidden="true" />
  }
  return <ChartNoAxesColumnIncreasing className="h-[18px] w-[18px]" aria-hidden="true" />
}

export function HomeExperience({ userId }: HomeExperienceProps) {
  const [recent, setRecent] = useState<UserConsultationRecord[]>([])
  const [sqById, setSqById] = useState<Record<string, string>>({})
  const [shouldAnimate, setShouldAnimate] = useState<boolean>(false)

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

  useEffect(() => {
    const sync = () => {
      setRecent(getRecentConsultations(userId))
    }
    sync()
    return subscribeUserActivity(sync)
  }, [userId])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      if (window.sessionStorage.getItem(HOME_ANIMATED_KEY) !== '1') {
        window.sessionStorage.setItem(HOME_ANIMATED_KEY, '1')
        setShouldAnimate(true)
      }
    } catch {
      // Ignora storage indisponível
    }
  }, [])

  const visibleRecent = recent.slice(0, 3)

  return (
    <div className="mx-auto w-full max-w-[1040px]">
      {/* Header minimalista claro — mobile (no desktop a navegação está no AppShell) */}
      <header className="mb-5 flex items-center justify-between md:hidden">
        <Link
          href="/app"
          aria-label="Cockpit Eleitoral — Início"
          className="inline-flex min-h-[44px] items-center gap-2.5 rounded-cx-input pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <span className="inline-flex h-[22px] items-end gap-[3.5px]" aria-hidden="true">
            <span className="h-[10px] w-[4.5px] rounded-[2px] bg-gold" />
            <span className="h-[16px] w-[4.5px] rounded-[2px] bg-gold" />
            <span className="h-[22px] w-[4.5px] rounded-[2px] bg-gold" />
          </span>
          <span className="font-display text-[15px] font-bold uppercase tracking-[0.03em] text-carbon">
            Cockpit Eleitoral
          </span>
        </Link>

        <Link
          href="/app/conta"
          aria-label="Minha conta"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-carbon text-pure shadow-cx-subtle transition-transform duration-cx-press ease-cx-out active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cloud"
        >
          <UserRound className="h-[19px] w-[19px]" aria-hidden="true" />
        </Link>
      </header>

      {/* Layout responsivo: 1 coluna compacta no mobile; 2 colunas equilibradas no desktop */}
      <div className="space-y-5 lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-start lg:gap-8 lg:space-y-0">
        {/* Coluna principal */}
        <div className="space-y-5">
          {/* 1. Recepção */}
          <section className={shouldAnimate ? 'cx-enter' : undefined}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="font-display text-[28px] font-bold leading-[1.15] tracking-[-0.03em] text-carbon sm:text-[32px]">
                  Olá, vamos <span className="text-gold-text">analisar?</span>
                </h1>
                <p className="mt-1.5 max-w-[44ch] font-ui text-[14.5px] leading-[1.5] text-cx-slate sm:text-[15px]">
                  Consulte candidatos, cidades, eleições e comparativos em um só lugar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => startCockpitDemo()}
                aria-label="Iniciar apresentação do sistema"
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-mist bg-pure px-3.5 font-ui text-[13px] font-semibold text-carbon shadow-cx-subtle transition-colors hover:border-gold/50 hover:bg-gold-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <Presentation className="h-3.5 w-3.5 text-gold-text" aria-hidden="true" />
                Demo
              </button>
            </div>
          </section>

          {/* 2. Busca global */}
          <section
            aria-label="Busca global"
            data-demo-target="home-search"
            className={shouldAnimate ? 'cx-enter cx-enter-delay-1' : undefined}
          >
            <GlobalSearchBar userId={userId} />
          </section>

          {/* 3. Quatro atalhos principais em linha única */}
          <section
            aria-label="Atalhos principais"
            data-demo-target="home-shortcuts"
            className={shouldAnimate ? 'cx-enter cx-enter-delay-1' : undefined}
          >
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {QUICK_SHORTCUTS.map((shortcut) => {
                const Icon = shortcut.icon
                return (
                  <Link
                    key={shortcut.id}
                    href={shortcut.href}
                    onClick={() =>
                      recordRecentConsultation(userId, {
                        id: `mod:${shortcut.id}`,
                        module: shortcut.module,
                        title: shortcut.label,
                        context: shortcut.context,
                        href: shortcut.href,
                      })
                    }
                    className={[
                      'flex min-h-[82px] flex-col items-center justify-center gap-2 rounded-[16px] px-1.5 py-3 text-center sm:min-h-[90px] sm:px-2',
                      'transition-[transform,background-color,border-color,box-shadow] duration-cx-press ease-cx-out active:scale-[0.97]',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cloud',
                      shortcut.highlighted
                        ? 'bg-gold text-carbon shadow-[0_6px_18px_-8px_rgba(242,185,0,0.65)] hover:bg-gold-hover'
                        : 'border border-mist/85 bg-pure text-carbon shadow-[0_1px_3px_rgba(24,25,27,0.04)] hover:border-cx-slate/30 hover:bg-pure',
                    ].join(' ')}
                  >
                    <Icon
                      className="h-[22px] w-[22px] shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span className="max-w-full truncate font-ui text-[11.5px] font-semibold leading-tight tracking-[-0.01em] sm:text-[13px]">
                      {shortcut.label}
                    </span>
                  </Link>
                )
              })}
            </div>
          </section>

          {/* 4. Card editorial Cenário 2026 no mobile (no desktop vai para a coluna lateral) */}
          <section
            aria-label="Destaque do momento"
            className={['lg:hidden', shouldAnimate ? 'cx-enter cx-enter-delay-2' : '']
              .filter(Boolean)
              .join(' ')}
          >
            <Cenario2026Card userId={userId} />
          </section>

          {/* 5. Consultas recentes */}
          <section
            aria-labelledby="home-recent-heading"
            className={shouldAnimate ? 'cx-enter cx-enter-delay-2' : undefined}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2
                id="home-recent-heading"
                className="font-display text-[18px] font-bold tracking-[-0.02em] text-carbon sm:text-[20px]"
              >
                Consultas recentes
              </h2>
              {recent.length > 0 ? (
                <Link
                  href="/app/explorar#recentes"
                  className="inline-flex min-h-[36px] items-center font-ui text-[13.5px] font-semibold text-gold-text transition-colors duration-cx-micro hover:text-carbon focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  Ver todas
                </Link>
              ) : null}
            </div>

            {visibleRecent.length === 0 ? (
              <div className="flex items-center gap-3.5 rounded-[16px] border border-mist/85 bg-pure px-4 py-5 shadow-[0_1px_2px_rgba(24,25,27,0.03)]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cloud text-cx-slate">
                  <Clock className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <p className="font-ui text-[14px] text-cx-slate">
                  Suas consultas recentes aparecerão aqui.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {visibleRecent.map((item) => {
                  const isCandidato = item.id.startsWith('cand:') || Boolean(item.sq)
                  const sq = item.sq ?? sqById[item.id]
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        className="group flex min-h-[68px] items-center gap-3.5 rounded-[16px] border border-mist/85 bg-pure px-4 py-3 shadow-[0_1px_3px_rgba(24,25,27,0.03)] transition-[border-color,transform,background-color] duration-cx-press ease-cx-out hover:border-cx-slate/30 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                      >
                        {isCandidato ? (
                          <CandidatoAvatar
                            nome={item.title}
                            sq={sq}
                            size="sm"
                            className="h-10 w-10 shrink-0"
                          />
                        ) : (
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cloud text-carbon">
                            <ModuleActivityIcon module={item.module} />
                          </span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-display text-[15px] font-semibold text-carbon">
                            {item.title}
                          </span>
                          <span className="mt-0.5 block truncate font-ui text-[13px] text-cx-slate">
                            {item.context}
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
            )}
          </section>
        </div>

        {/* Coluna lateral no desktop: Card editorial Cenário 2026 */}
        <aside
          aria-label="Destaque do momento"
          className="hidden lg:sticky lg:top-20 lg:block"
        >
          <Cenario2026Card userId={userId} />
        </aside>
      </div>
    </div>
  )
}
