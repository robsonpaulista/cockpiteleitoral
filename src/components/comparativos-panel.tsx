'use client'

import { useEffect, useMemo, useState } from 'react'
import { Filter, X } from 'lucide-react'
import type { ResultadoSecao2026Payload } from '@/lib/resultado-secao-2026'
import { filtrarSecoes2026, listarCandidatos2026 } from '@/lib/resultado-secao-2026'
import { fetchResultadoSecao2026 } from '@/lib/services/resultado-secao-2026'
import {
  abreviarCargo,
  CANDIDATO_CORES,
  corCandidato,
  corTextoSobreCandidato,
  nomeProprio,
} from '@/lib/comparativo-ui'
import { ComparativoSecoes2026 } from '@/components/comparativo-secoes-2026'
import { CandidatoAvatar } from '@/components/candidato-avatar'

const MAX_COMPARADOS = CANDIDATO_CORES.length

const selectClass =
  'h-11 w-full rounded-xl border border-graphite/10 bg-[#f7f8f9] px-3 text-sm font-medium text-graphite outline-none transition focus:border-yellow focus:bg-white'

export function ComparativosPanel() {
  const [payload, setPayload] = useState<ResultadoSecao2026Payload | null>(null)
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [comparados, setComparados] = useState<number[]>([])
  const [cargoParceiro, setCargoParceiro] = useState('')
  const [municipioCodigo, setMunicipioCodigo] = useState('')
  const [filtrosAbertos, setFiltrosAbertos] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setErro(null)
    fetchResultadoSecao2026()
      .then((data) => {
        if (!alive) return
        setPayload(data)
      })
      .catch((e: unknown) => {
        if (!alive) return
        setErro(e instanceof Error ? e.message : 'Falha ao carregar resultados')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const candidatosOrdenados = useMemo(
    () => (payload ? listarCandidatos2026(payload) : []),
    [payload],
  )

  const cargos = useMemo(() => {
    const set = new Set(candidatosOrdenados.map((c) => c.cargo).filter(Boolean))
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [candidatosOrdenados])

  const municipios = useMemo(() => {
    if (!payload) return []
    return [...payload.municipios].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [payload])

  const municipioSel = useMemo(
    () => municipios.find((m) => m.codigo === municipioCodigo) ?? null,
    [municipioCodigo, municipios],
  )

  const secoesEscopo = useMemo(() => {
    if (!payload) return []
    return filtrarSecoes2026(payload.secoes, {
      municipio: municipioCodigo || null,
    })
  }, [municipioCodigo, payload])

  const cargoComparado =
    cargoParceiro ||
    (payload && comparados[0] != null ? payload.candidatos[comparados[0]]?.cargo : '') ||
    cargos[0] ||
    ''

  const disponiveis = useMemo(() => {
    if (!payload || !cargoComparado) return []
    return payload.candidatos
      .map((c, i) => ({ c, i }))
      .filter(({ c, i }) => c.cargo === cargoComparado && !comparados.includes(i))
      .sort((a, b) => a.c.nome.localeCompare(b.c.nome, 'pt-BR'))
  }, [cargoComparado, comparados, payload])

  function adicionar(i: number) {
    setComparados((prev) =>
      prev.includes(i) || prev.length >= MAX_COMPARADOS ? prev : [...prev, i],
    )
  }

  function remover(i: number) {
    setComparados((prev) => prev.filter((p) => p !== i))
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-graphite/10 bg-white px-6 py-16 text-center shadow-ck">
        <p className="text-sm text-ck-muted">Carregando comparativos…</p>
      </div>
    )
  }

  if (erro || !payload) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-sm text-red-700">
        {erro || 'Payload indisponível. Confira RESULTADO_SECAO_2026_PATH no .env.local.'}
      </div>
    )
  }

  const podeAdicionar = comparados.length < MAX_COMPARADOS
  const escopoLabel = municipioSel
    ? `${municipioSel.nome} · seções do município`
    : 'Todos os municípios · todas as seções'
  const pronto = comparados.length >= 2

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-graphite sm:text-2xl">
            Comparativo por seção
          </h2>
          <p className="mt-1 max-w-xl text-sm text-ck-muted">
            Diferença real entre candidatos, seção a seção.
          </p>
        </div>
        {pronto ? (
          <button
            type="button"
            onClick={() => setFiltrosAbertos((v) => !v)}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-yellow px-4 text-[13px] font-bold text-graphite shadow-[0_6px_16px_rgba(242,185,0,0.35)] transition hover:bg-yellow-hot"
          >
            <Filter className="h-3.5 w-3.5" />
            {filtrosAbertos ? 'Ocultar filtros' : 'Alterar filtros'}
          </button>
        ) : null}
      </div>

      {(filtrosAbertos || !pronto) && (
        <section className="rounded-2xl border border-graphite/8 bg-white p-4 shadow-ck sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block min-w-0">
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-ck-muted">
                Município
              </span>
              <select
                value={municipioCodigo}
                onChange={(e) => setMunicipioCodigo(e.target.value)}
                className={selectClass}
              >
                <option value="">Todos os municípios</option>
                {municipios.map((m) => (
                  <option key={m.codigo} value={m.codigo}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="block min-w-0">
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-ck-muted">
                Cargo
              </span>
              <select
                value={cargoComparado}
                onChange={(e) => setCargoParceiro(e.target.value)}
                className={selectClass}
                aria-label="Cargo do candidato"
              >
                {cargos.map((cargo) => (
                  <option key={cargo} value={cargo}>
                    {cargo}
                  </option>
                ))}
              </select>
            </label>
            <label className="block min-w-0 sm:col-span-2 lg:col-span-1">
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-ck-muted">
                Candidatos
                {comparados.length > 0 ? (
                  <span className="ml-1.5 normal-case tracking-normal text-graphite">
                    · {comparados.length} selecionado{comparados.length === 1 ? '' : 's'}
                  </span>
                ) : null}
              </span>
              {podeAdicionar ? (
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) adicionar(Number(e.target.value))
                  }}
                  className={selectClass}
                  aria-label="Adicionar candidato"
                >
                  <option value="">Adicionar candidato…</option>
                  {disponiveis.map(({ c, i }) => (
                    <option key={c.id} value={i}>
                      {nomeProprio(c.nome)} ({c.numero})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="flex h-11 items-center text-[12px] text-ck-muted">
                  Máximo de {MAX_COMPARADOS} candidatos
                </p>
              )}
            </label>
          </div>

          {comparados.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {comparados.map((i, n) => {
                const c = payload.candidatos[i]
                if (!c) return null
                return (
                  <span
                    key={c.id}
                    className="inline-flex items-center gap-2 rounded-full border border-graphite/8 bg-[#f7f8f9] py-1 pl-1 pr-2.5 text-[12px] font-semibold text-graphite"
                  >
                    <span className="relative">
                      <CandidatoAvatar nome={c.nome} sq={c.sq} corPosicao={n} size="sm" />
                      <span
                        className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white"
                        style={{ backgroundColor: corCandidato(n) }}
                        aria-hidden
                      />
                    </span>
                    {n === 0 && comparados.length > 1 ? (
                      <span
                        className="rounded-full px-1.5 py-px text-[9px] font-bold tracking-wide"
                        style={{
                          backgroundColor: corCandidato(0),
                          color: corTextoSobreCandidato(0),
                        }}
                      >
                        REF
                      </span>
                    ) : null}
                    <span className="min-w-0 truncate">{nomeProprio(c.nome)}</span>
                    <span className="hidden text-ck-muted sm:inline">· {abreviarCargo(c.cargo)}</span>
                    <button
                      type="button"
                      onClick={() => remover(i)}
                      aria-label={`Remover ${nomeProprio(c.nome)}`}
                      className="rounded-full p-0.5 text-ck-muted transition hover:bg-white hover:text-graphite"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )
              })}
              <button
                type="button"
                onClick={() => setComparados([])}
                className="text-[12px] font-medium text-ck-muted transition hover:text-graphite"
              >
                Limpar
              </button>
            </div>
          ) : (
            <p className="mt-4 text-[13px] text-ck-muted">
              Adicione pelo menos dois candidatos para começar.
            </p>
          )}
        </section>
      )}

      {pronto ? (
        <ComparativoSecoes2026
          key={`${comparados.join('-')}|${municipioCodigo || 'todos'}`}
          payload={payload}
          secoes={secoesEscopo}
          indices={comparados}
          escopoLabel={escopoLabel}
        />
      ) : (
        <div className="rounded-2xl border border-dashed border-graphite/15 bg-white px-6 py-16 text-center shadow-ck">
          <p className="text-sm font-medium text-graphite">Escolha ao menos dois candidatos</p>
          <p className="mt-1 text-[13px] text-ck-muted">
            O primeiro entra como referência; os demais são comparados seção a seção.
          </p>
        </div>
      )}
    </div>
  )
}
