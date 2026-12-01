'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Bookmark,
  Briefcase,
  ChevronRight,
  MapPin,
  Search,
  UserRound,
  X,
} from 'lucide-react'
import {
  searchGlobalElectoralData,
  type GlobalSearchGroupedResult,
  type GlobalSearchItem,
} from '@/lib/services/busca-global-service'
import {
  getSavedConsultations,
  recordRecentConsultation,
  subscribeUserActivity,
  toggleSavedConsultation,
} from '@/lib/services/user-activity-store'
import { ErrorState, LoadingState } from '@/components/ui'

interface GlobalSearchBarProps {
  userId?: string | null
  autoFocus?: boolean
  placeholder?: string
  className?: string
}

const EMPTY_RESULT: GlobalSearchGroupedResult = {
  candidatos: [],
  cidades: [],
  cargos: [],
  total: 0,
}

export function GlobalSearchBar({
  userId,
  autoFocus = false,
  placeholder = 'Buscar candidato, cidade ou cargo',
  className = '',
}: GlobalSearchBarProps) {
  const router = useRouter()
  const listboxId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState<string>('')
  const [focused, setFocused] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<GlobalSearchGroupedResult>(EMPTY_RESULT)
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set<string>())

  useEffect(() => {
    const syncSaved = () => {
      const list = getSavedConsultations(userId)
      setSavedIds(new Set(list.map((item) => item.id)))
    }
    syncSaved()
    return subscribeUserActivity(syncSaved)
  }, [userId])

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setFocused(false)
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setFocused(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setResults(EMPTY_RESULT)
      setError(null)
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)

    const timer = window.setTimeout(async () => {
      try {
        const grouped = await searchGlobalElectoralData(trimmed, 4)
        if (!cancelled) {
          setResults(grouped)
          setLoading(false)
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : 'Não foi possível concluir a busca agora.'
          setError(message)
          setResults(EMPTY_RESULT)
          setLoading(false)
        }
      }
    }, 180)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [query])

  function handleSelect(item: GlobalSearchItem) {
    recordRecentConsultation(userId, {
      id: item.id,
      module: item.moduleKey,
      title: item.title,
      context: item.subtitle,
      href: item.href,
    })
    setFocused(false)
    router.push(item.href)
  }

  function handleToggleSave(item: GlobalSearchItem) {
    toggleSavedConsultation(userId, {
      id: item.id,
      module: item.moduleKey,
      title: item.title,
      context: item.subtitle,
      href: item.href,
    })
  }

  const trimmedQuery = query.trim()
  const showPanel = focused && trimmedQuery.length >= 2

  const groups: ReadonlyArray<{
    key: string
    label: string
    items: GlobalSearchItem[]
    icon: typeof UserRound
  }> = [
    { key: 'candidatos', label: 'Candidatos', items: results.candidatos, icon: UserRound },
    { key: 'cidades', label: 'Cidades', items: results.cidades, icon: MapPin },
    { key: 'cargos', label: 'Cargos', items: results.cargos, icon: Briefcase },
  ].filter((group) => group.items.length > 0)

  return (
    <div ref={containerRef} className={['relative w-full', className].filter(Boolean).join(' ')}>
      <div
        className={[
          'flex min-h-[48px] items-center gap-2.5 rounded-full border bg-pure px-4',
          'shadow-[0_1px_3px_rgba(24,25,27,0.04)]',
          'transition-[border-color,box-shadow] duration-cx-micro ease-cx-out',
          focused
            ? 'border-gold ring-2 ring-gold/20'
            : 'border-mist hover:border-cx-slate/40',
        ].join(' ')}
      >
        <Search
          className={[
            'h-[19px] w-[19px] shrink-0 transition-colors duration-cx-micro',
            focused ? 'text-carbon' : 'text-cx-slate',
          ].join(' ')}
          aria-hidden="true"
        />

        <input
          type="search"
          role="combobox"
          aria-controls={listboxId}
          aria-expanded={showPanel}
          aria-autocomplete="list"
          aria-label={placeholder}
          autoFocus={autoFocus}
          value={query}
          onFocus={() => setFocused(true)}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="h-full w-full min-w-0 bg-transparent py-2.5 font-ui text-[16px] text-carbon placeholder:text-cx-slate focus:outline-none sm:text-[15px]"
        />

        {query.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setResults(EMPTY_RESULT)
              setError(null)
            }}
            aria-label="Limpar busca"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-cx-slate transition-colors duration-cx-press hover:bg-cloud hover:text-carbon focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {showPanel ? (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Resultados da busca"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 max-h-[380px] overflow-y-auto rounded-[18px] border border-mist bg-pure p-2 shadow-[0_16px_40px_-12px_rgba(24,25,27,0.16)]"
        >
          {loading ? (
            <LoadingState compact label="Buscando na base eleitoral…" />
          ) : error ? (
            <div className="p-2">
              <ErrorState compact message={error} />
            </div>
          ) : results.total === 0 ? (
            <div className="px-4 py-7 text-center">
              <p className="font-ui text-[14px] font-medium text-carbon">
                Nenhum resultado encontrado para &ldquo;{trimmedQuery}&rdquo;.
              </p>
              <p className="mt-1 font-ui text-cx-caption text-cx-slate">
                Tente buscar por nome de candidato, município ou cargo.
              </p>
            </div>
          ) : (
            <div className="space-y-2 py-1">
              {groups.map((group) => {
                const GroupIcon = group.icon
                return (
                  <div key={group.key}>
                    <p className="px-3 py-1 font-ui text-[11px] font-semibold uppercase tracking-[0.08em] text-cx-slate">
                      {group.label}
                    </p>
                    <ul className="space-y-0.5">
                      {group.items.map((item) => {
                        const saved = savedIds.has(item.id)
                        return (
                          <li
                            key={item.id}
                            className="flex items-center gap-1 rounded-[12px] transition-colors duration-cx-press hover:bg-cloud"
                          >
                            <button
                              type="button"
                              onClick={() => handleSelect(item)}
                              className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
                            >
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cloud text-carbon">
                                <GroupIcon className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-ui text-[14px] font-semibold text-carbon">
                                  {item.title}
                                </span>
                                <span className="block truncate font-ui text-[12.5px] text-cx-slate">
                                  {item.subtitle}
                                </span>
                              </span>
                              <ChevronRight
                                className="h-4 w-4 shrink-0 text-cx-slate/70"
                                aria-hidden="true"
                              />
                            </button>

                            {userId ? (
                              <button
                                type="button"
                                onClick={() => handleToggleSave(item)}
                                aria-label={
                                  saved
                                    ? `Remover ${item.title} dos salvos`
                                    : `Salvar ${item.title}`
                                }
                                aria-pressed={saved}
                                className={[
                                  'mr-1.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                                  'transition-colors duration-cx-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                                  saved
                                    ? 'bg-gold-soft text-gold-text'
                                    : 'text-cx-slate hover:bg-pure hover:text-carbon',
                                ].join(' ')}
                              >
                                <Bookmark
                                  className="h-4 w-4"
                                  fill={saved ? 'currentColor' : 'none'}
                                  aria-hidden="true"
                                />
                              </button>
                            ) : null}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
