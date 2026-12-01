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
} from 'lucide-react'
import {
  getRecentConsultations,
  recordRecentConsultation,
  subscribeUserActivity,
  type ActivityModule,
  type UserConsultationRecord,
} from '@/lib/services/user-activity-store'
import { GlobalSearchBar } from './global-search-bar'

interface ExplorarViewProps {
  userId: string
}

const MODULES = [
  {
    id: 'resultados',
    title: 'Resultados eleitorais',
    description: 'Consulte votos por candidato, município, bairro e seção eleitoral.',
    href: '/app/resultados',
    icon: ChartNoAxesColumnIncreasing,
    module: 'resultados' as const,
  },
  {
    id: 'comparativos',
    title: 'Comparativo de candidatos',
    description: 'Compare o desempenho de dois candidatos seção a seção.',
    href: '/app/comparativos',
    icon: ArrowLeftRight,
    module: 'comparativos' as const,
  },
  {
    id: 'evolucao',
    title: 'Histórico eleitoral',
    description: 'Acompanhe a trajetória entre 2022, 2024 e 2026.',
    href: '/app/evolucao',
    icon: History,
    module: 'evolucao' as const,
  },
  {
    id: 'cidade',
    title: 'Painel por cidade',
    description: 'Visão política consolidada por município e distribuição de votos.',
    href: '/app/cidade',
    icon: MapPin,
    module: 'cidade' as const,
  },
] as const

function ModuleIcon({ module }: { module: ActivityModule }) {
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

export function ExplorarView({ userId }: ExplorarViewProps) {
  const [recent, setRecent] = useState<UserConsultationRecord[]>([])

  useEffect(() => {
    const sync = () => setRecent(getRecentConsultations(userId))
    sync()
    return subscribeUserActivity(sync)
  }, [userId])

  return (
    <div className="mx-auto w-full max-w-[840px] space-y-6">
      <header>
        <h1 className="font-display text-cx-page text-carbon sm:text-[28px]">Explorar</h1>
        <p className="mt-1 font-ui text-cx-body text-cx-slate">
          Busque na base eleitoral ou acesse diretamente cada módulo de análise.
        </p>
      </header>

      <GlobalSearchBar userId={userId} />

      <section aria-labelledby="explorar-modulos-heading">
        <h2
          id="explorar-modulos-heading"
          className="mb-3 font-display text-[17px] font-bold tracking-[-0.015em] text-carbon"
        >
          Módulos de consulta
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          {MODULES.map((mod) => {
            const Icon = mod.icon
            return (
              <Link
                key={mod.id}
                href={mod.href}
                onClick={() =>
                  recordRecentConsultation(userId, {
                    id: `mod:${mod.id}`,
                    module: mod.module,
                    title: mod.title,
                    context: mod.description,
                    href: mod.href,
                  })
                }
                className="group flex items-start gap-3.5 rounded-[16px] border border-mist/85 bg-pure p-4 shadow-[0_1px_3px_rgba(24,25,27,0.03)] transition-[border-color,transform] duration-cx-press ease-cx-out hover:border-cx-slate/35 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-cloud text-carbon transition-colors duration-cx-micro group-hover:bg-gold-soft group-hover:text-gold-text">
                  <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-display text-[15px] font-semibold text-carbon">
                      {mod.title}
                    </span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-cx-slate/70 transition-transform duration-cx-micro group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="mt-1 block font-ui text-[13px] leading-[1.45] text-cx-slate">
                    {mod.description}
                  </span>
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      <section id="recentes" aria-labelledby="explorar-recentes-heading">
        <h2
          id="explorar-recentes-heading"
          className="mb-3 font-display text-[17px] font-bold tracking-[-0.015em] text-carbon"
        >
          Consultas recentes
        </h2>

        {recent.length === 0 ? (
          <div className="flex items-center gap-3.5 rounded-[16px] border border-mist/85 bg-pure px-4 py-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cloud text-cx-slate">
              <Clock className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <p className="font-ui text-[14px] text-cx-slate">
              Suas consultas recentes aparecerão aqui.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {recent.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="group flex min-h-[64px] items-center gap-3.5 rounded-[16px] border border-mist/85 bg-pure px-4 py-3 transition-[border-color,transform] duration-cx-press ease-cx-out hover:border-cx-slate/30 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cloud text-carbon">
                    <ModuleIcon module={item.module} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-[15px] font-semibold text-carbon">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block truncate font-ui text-[13px] text-cx-slate">
                      {item.context}
                    </span>
                  </span>
                  <ChevronRight
                    className="h-[18px] w-[18px] shrink-0 text-cx-slate/70"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
