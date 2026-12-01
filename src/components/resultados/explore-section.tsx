'use client'

import { ChevronRight, Layers, ListOrdered, Map as MapIcon } from 'lucide-react'
import { formatarNomeTerritorio } from '@/lib/resultados-format'

export type ExploreTab = 'mapa' | 'municipios' | 'bairros'

interface ExploreSectionProps {
  activeTab: ExploreTab | null
  selectedMunicipioName?: string | null
  municipiosComVoto: number
  onSelectTab: (tab: ExploreTab) => void
}

const EXPLORE_ITEMS: ReadonlyArray<{
  key: ExploreTab
  title: string
  description: string
  icon: typeof MapIcon
}> = [
  {
    key: 'mapa',
    title: 'Mapa eleitoral',
    description: 'Distribuição geográfica dos votos',
    icon: MapIcon,
  },
  {
    key: 'municipios',
    title: 'Municípios',
    description: 'Ranking de votação por município',
    icon: ListOrdered,
  },
  {
    key: 'bairros',
    title: 'Bairros e seções',
    description: 'Detalhamento dos resultados eleitorais',
    icon: Layers,
  },
]

export function ExploreSection({
  activeTab,
  selectedMunicipioName,
  municipiosComVoto,
  onSelectTab,
}: ExploreSectionProps) {
  return (
    <section aria-labelledby="explore-results-heading">
      <h3
        id="explore-results-heading"
        className="mb-3 font-display text-[17px] font-bold tracking-[-0.02em] text-carbon sm:text-[18px]"
      >
        Explore os resultados
      </h3>

      <div className="grid gap-2.5 sm:grid-cols-3 sm:gap-3">
        {EXPLORE_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.key
          const dynamicDescription =
            item.key === 'bairros' && selectedMunicipioName
              ? `Em ${formatarNomeTerritorio(selectedMunicipioName)}`
              : item.key === 'municipios' && municipiosComVoto > 0
                ? `${item.description} (${municipiosComVoto})`
                : item.description

          return (
            <button
              key={item.key}
              type="button"
              aria-expanded={isActive}
              onClick={() => onSelectTab(item.key)}
              className={[
                'group flex min-h-[68px] w-full items-center gap-3.5 rounded-[16px] border p-4 text-left',
                'transition-[border-color,background-color,box-shadow,transform] duration-cx-press ease-cx-out active:scale-[0.99]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                'sm:flex-col sm:items-start sm:justify-between sm:gap-3',
                isActive
                  ? 'border-gold bg-pure shadow-[0_6px_20px_-10px_rgba(242,185,0,0.45)] ring-1 ring-gold/40'
                  : 'border-mist/85 bg-pure shadow-[0_1px_3px_rgba(24,25,27,0.03)] hover:border-cx-slate/35',
              ].join(' ')}
            >
              <span
                className={[
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] transition-colors duration-cx-micro',
                  isActive
                    ? 'bg-gold text-carbon'
                    : 'bg-gold-soft text-gold-text group-hover:bg-gold/25',
                ].join(' ')}
              >
                <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
              </span>

              <span className="min-w-0 flex-1 sm:w-full">
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate font-display text-[15px] font-bold text-carbon">
                    {item.title}
                  </span>
                  <ChevronRight
                    className={[
                      'h-4 w-4 shrink-0 transition-transform duration-cx-micro',
                      isActive
                        ? 'rotate-90 text-gold-text'
                        : 'text-cx-slate/70 group-hover:translate-x-0.5 group-hover:text-carbon',
                    ].join(' ')}
                    aria-hidden="true"
                  />
                </span>
                <span className="mt-0.5 block truncate font-ui text-[12.5px] text-cx-slate sm:whitespace-normal">
                  {dynamicDescription}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
