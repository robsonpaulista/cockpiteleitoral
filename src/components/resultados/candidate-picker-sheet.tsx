'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Search, X } from 'lucide-react'
import type { ResultadoSecao2026Candidato } from '@/lib/resultado-secao-2026'
import { normalizeSearchText } from '@/lib/services/busca-global-service'
import { nomeProprio } from '@/lib/comparativo-ui'
import { CandidatoAvatar } from '@/components/candidato-avatar'

interface CandidatePickerSheetProps {
  open: boolean
  candidatos: ResultadoSecao2026Candidato[]
  selectedId: string
  cargoContexto?: string
  onClose: () => void
  onSelect: (candidatoId: string) => void
}

const INITIAL_VISIBLE = 60

export function CandidatePickerSheet({
  open,
  candidatos,
  selectedId,
  cargoContexto,
  onClose,
  onSelect,
}: CandidatePickerSheetProps) {
  const [query, setQuery] = useState<string>('')
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_VISIBLE)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) {
      setQuery('')
      setVisibleCount(INITIAL_VISIBLE)
      return
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus()
    }, 60)

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [open, onClose])

  const filtrados = useMemo(() => {
    const q = normalizeSearchText(query)
    if (!q) return candidatos
    const tokens = q.split(/\s+/).filter(Boolean)
    return candidatos.filter((c) => {
      const hay = normalizeSearchText(`${c.nome} ${c.numero} ${c.partido ?? ''} ${c.cargo}`)
      return tokens.every((t) => hay.includes(t))
    })
  }, [candidatos, query])

  if (!open) return null

  const visiveis = filtrados.slice(0, visibleCount)
  const temMais = visiveis.length < filtrados.length

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="candidate-picker-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-carbon/55 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-[24px] bg-pure shadow-[0_-12px_40px_rgba(24,25,27,0.28)] sm:max-h-[82dvh] sm:rounded-[20px]"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        {/* Handle visual mobile */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-mist" />
        </div>

        {/* Cabeçalho */}
        <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-3 sm:pt-4">
          <div className="min-w-0">
            <h2
              id="candidate-picker-title"
              className="font-display text-[18px] font-bold tracking-[-0.02em] text-carbon"
            >
              Selecionar candidato
            </h2>
            <p className="mt-0.5 truncate font-ui text-[12.5px] text-cx-slate cx-tabular">
              {cargoContexto ? `${nomeProprio(cargoContexto)} · ` : 'Todos os cargos · '}
              {filtrados.length}{' '}
              {filtrados.length === 1 ? 'candidato' : 'candidatos'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar seletor de candidatos"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-cx-slate transition-colors duration-cx-press hover:bg-cloud hover:text-carbon focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Campo de busca */}
        <div className="border-b border-mist/80 px-5 pb-3.5">
          <div className="flex min-h-[48px] items-center gap-2.5 rounded-cx-input border border-mist bg-cloud/75 px-3.5 transition-[border-color,background-color,box-shadow] duration-cx-micro focus-within:border-gold focus-within:bg-pure focus-within:ring-2 focus-within:ring-gold/20">
            <Search className="h-[18px] w-[18px] shrink-0 text-cx-slate" aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setVisibleCount(INITIAL_VISIBLE)
              }}
              placeholder="Buscar por nome, número ou partido"
              aria-label="Buscar candidato por nome, número ou partido"
              className="h-full w-full min-w-0 bg-transparent py-2.5 font-ui text-[16px] text-carbon placeholder:text-cx-slate focus:outline-none sm:text-[15px]"
            />
            {query.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setVisibleCount(INITIAL_VISIBLE)
                  inputRef.current?.focus()
                }}
                aria-label="Limpar busca"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-cx-slate hover:bg-cloud hover:text-carbon"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Lista de candidatos */}
        <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          {visiveis.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="font-ui text-[14.5px] font-medium text-carbon">
                Nenhum candidato encontrado
              </p>
              <p className="mt-1 font-ui text-[13px] text-cx-slate">
                Tente buscar por outro nome, número ou sigla partidária.
              </p>
            </div>
          ) : (
            <ul role="listbox" aria-label="Candidatos disponíveis" className="space-y-0.5">
              {visiveis.map((c) => {
                const isSelected = c.id === selectedId
                const meta = [c.partido, `Nº ${c.numero}`, nomeProprio(c.cargo)]
                  .filter(Boolean)
                  .join(' · ')

                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => onSelect(c.id)}
                      className={[
                        'flex min-h-[60px] w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left',
                        'transition-colors duration-cx-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold',
                        isSelected
                          ? 'bg-gold-soft/85 text-carbon'
                          : 'hover:bg-cloud active:bg-cloud',
                      ].join(' ')}
                    >
                      <CandidatoAvatar nome={c.nome} sq={c.sq} size="sm" />

                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-[15px] font-semibold text-carbon">
                          {nomeProprio(c.nome)}
                        </span>
                        <span className="mt-0.5 block truncate font-ui text-[12.5px] text-cx-slate cx-tabular">
                          {meta}
                        </span>
                      </span>

                      {isSelected ? (
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold text-carbon">
                          <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                        </span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

          {temMais ? (
            <div className="px-3 pb-2 pt-3">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + INITIAL_VISIBLE)}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-cx-button border border-mist bg-cloud font-ui text-[13.5px] font-semibold text-carbon transition-colors hover:bg-pure"
              >
                Mostrar mais ({filtrados.length - visiveis.length} restantes)
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
