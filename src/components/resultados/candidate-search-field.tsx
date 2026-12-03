'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Search, X } from 'lucide-react'
import type { ResultadoSecao2026Candidato } from '@/lib/resultado-secao-2026'
import { normalizeSearchText } from '@/lib/services/busca-global-service'
import { nomeProprio } from '@/lib/comparativo-ui'
import { CandidatoAvatar } from '@/components/candidato-avatar'

interface CandidateSearchFieldProps {
  candidatos: ResultadoSecao2026Candidato[]
  selectedId: string
  onSelect: (candidatoId: string) => void
  disabled?: boolean
  autoFocus?: boolean
}

const MAX_VISIBLE = 40

export function CandidateSearchField({
  candidatos,
  selectedId,
  onSelect,
  disabled = false,
  autoFocus = false,
}: CandidateSearchFieldProps) {
  const selected = useMemo(
    () => candidatos.find((c) => c.id === selectedId) ?? null,
    [candidatos, selectedId],
  )

  const [query, setQuery] = useState<string>(
    selected ? `${nomeProprio(selected.nome)} (${selected.numero})` : '',
  )
  const [aberto, setAberto] = useState<boolean>(false)
  const [highlightIndex, setHighlightIndex] = useState<number>(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (!aberto) {
      setQuery(selected ? `${nomeProprio(selected.nome)} (${selected.numero})` : '')
    }
  }, [aberto, selected])

  useEffect(() => {
    if (!autoFocus) return
    const timer = window.setTimeout(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    }, 40)
    return () => window.clearTimeout(timer)
  }, [autoFocus])

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setAberto(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [])

  const filtrados = useMemo(() => {
    const selectedLabel = selected
      ? `${nomeProprio(selected.nome)} (${selected.numero})`
      : ''
    const q = normalizeSearchText(query)
    const usandoRotuloSelecionado = Boolean(selected && query === selectedLabel)

    const base =
      !q || usandoRotuloSelecionado
        ? candidatos
        : candidatos.filter((c) => {
            const tokens = q.split(/\s+/).filter(Boolean)
            const hay = normalizeSearchText(
              `${c.nome} ${c.numero} ${c.partido ?? ''} ${c.cargo}`,
            )
            return tokens.every((t) => hay.includes(t))
          })

    return base.slice(0, MAX_VISIBLE)
  }, [candidatos, query, selected])

  useEffect(() => {
    setHighlightIndex(0)
  }, [query, aberto])

  useEffect(() => {
    if (!aberto) return
    const item = listRef.current?.querySelector<HTMLElement>(`[data-index="${highlightIndex}"]`)
    item?.scrollIntoView({ block: 'nearest' })
  }, [aberto, highlightIndex])

  function abrirLista(selectText = false) {
    if (disabled) return
    setAberto(true)
    if (selectText) {
      window.requestAnimationFrame(() => inputRef.current?.select())
    }
  }

  function selecionar(id: string) {
    onSelect(id)
    setAberto(false)
  }

  function limpar() {
    setQuery('')
    setAberto(true)
    inputRef.current?.focus()
  }

  return (
    <div ref={rootRef} className="relative">
      <div
        className={[
          'flex min-h-[50px] items-center gap-2.5 rounded-cx-input border bg-pure px-3.5',
          'transition-[border-color,box-shadow] duration-cx-micro ease-cx-out',
          aberto
            ? 'border-gold ring-2 ring-gold/20'
            : selected
              ? 'border-gold/70'
              : 'border-mist',
          disabled ? 'cursor-not-allowed opacity-60' : '',
        ].join(' ')}
      >
        <Search className="h-[18px] w-[18px] shrink-0 text-cx-slate" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          disabled={disabled}
          placeholder="Buscar por nome, número ou partido"
          aria-label="Buscar candidato por nome, número ou partido"
          aria-expanded={aberto}
          aria-controls="candidate-search-results"
          aria-autocomplete="list"
          role="combobox"
          autoComplete="off"
          onFocus={() => abrirLista(true)}
          onClick={() => abrirLista(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setAberto(true)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              setAberto(false)
              inputRef.current?.blur()
              return
            }
            if (!aberto && (e.key === 'ArrowDown' || e.key === 'Enter')) {
              setAberto(true)
              return
            }
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setHighlightIndex((i) => Math.min(i + 1, Math.max(filtrados.length - 1, 0)))
              return
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              setHighlightIndex((i) => Math.max(i - 1, 0))
              return
            }
            if (e.key === 'Enter' && aberto && filtrados[highlightIndex]) {
              e.preventDefault()
              selecionar(filtrados[highlightIndex].id)
            }
          }}
          className="h-full w-full min-w-0 bg-transparent py-3 font-ui text-[16px] text-carbon placeholder:text-cx-slate focus:outline-none sm:text-[15px]"
        />
        {query.length > 0 ? (
          <button
            type="button"
            onClick={limpar}
            aria-label="Limpar busca de candidato"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-cx-slate hover:bg-cloud hover:text-carbon"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {aberto && !disabled ? (
        <div
          id="candidate-search-results"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-[16px] border border-mist bg-pure shadow-[0_12px_32px_rgba(24,25,27,0.14)]"
        >
          <div className="max-h-[min(52vh,340px)] overflow-y-auto overscroll-contain px-1.5 py-1.5">
            {filtrados.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <p className="font-ui text-[14px] font-medium text-carbon">
                  Nenhum candidato encontrado
                </p>
                <p className="mt-1 font-ui text-[12.5px] text-cx-slate">
                  Tente outro nome, número ou partido.
                </p>
              </div>
            ) : (
              <ul
                ref={listRef}
                role="listbox"
                aria-label="Candidatos encontrados"
                className="space-y-0.5"
              >
                {filtrados.map((c, index) => {
                  const isSelected = c.id === selectedId
                  const isHighlighted = index === highlightIndex
                  const meta = [c.partido, `Nº ${c.numero}`, nomeProprio(c.cargo)]
                    .filter(Boolean)
                    .join(' · ')

                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        role="option"
                        data-index={index}
                        aria-selected={isSelected}
                        onMouseEnter={() => setHighlightIndex(index)}
                        onClick={() => selecionar(c.id)}
                        className={[
                          'flex min-h-[56px] w-full items-center gap-3 rounded-[12px] px-2.5 py-2 text-left',
                          'transition-colors duration-cx-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold',
                          isSelected || isHighlighted
                            ? 'bg-gold-soft/80 text-carbon'
                            : 'hover:bg-cloud',
                        ].join(' ')}
                      >
                        <CandidatoAvatar nome={c.nome} sq={c.sq} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-display text-[14.5px] font-semibold text-carbon">
                            {nomeProprio(c.nome)}
                          </span>
                          <span className="mt-0.5 block truncate font-ui text-[12px] text-cx-slate cx-tabular">
                            {meta}
                          </span>
                        </span>
                        {isSelected ? (
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold text-carbon">
                            <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                          </span>
                        ) : null}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
