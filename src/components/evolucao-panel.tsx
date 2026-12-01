'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Briefcase,
  Check,
  Minus,
  Search,
  TrendingDown,
  TrendingUp,
  UserRound,
} from 'lucide-react'
import type { ResultadoSecao2026Payload } from '@/lib/resultado-secao-2026'
import { formatarVotos2026, listarCandidatos2026 } from '@/lib/resultado-secao-2026'
import { fetchResultadoSecao2026 } from '@/lib/services/resultado-secao-2026'
import {
  fetchEvolucaoComparar,
  type EvolucaoCompararResponse,
  type MatchAnoResumo,
} from '@/lib/services/evolucao'
import { formatarDeltaPct, formatarDeltaVotos } from '@/lib/evolucao-historica'
import { abreviarCargo, nomeProprio } from '@/lib/comparativo-ui'
import { CandidatoAvatar } from '@/components/candidato-avatar'

const PAGE_SIZE = 40
type SortKey = 'nome' | 'votos2026' | 'votos2024' | 'votos2022' | 'delta' | 'pct'
type SortDir = 'asc' | 'desc'

const selectClass =
  'h-11 w-full appearance-none rounded-xl border border-graphite/10 bg-[#f7f8f9] py-2 pl-10 pr-3 text-sm font-medium text-graphite outline-none transition focus:border-yellow focus:bg-white'

function rotuloMotivo(motivo: MatchAnoResumo['motivo']): string {
  if (motivo === 'civil') return 'nome civil'
  if (motivo === 'urna') return 'nome de urna'
  return 'nome'
}

export function EvolucaoPanel({
  initialCargo = '',
  initialNumero = '',
}: {
  initialCargo?: string
  initialNumero?: string
} = {}) {
  const [payload, setPayload] = useState<ResultadoSecao2026Payload | null>(null)
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [cargo, setCargo] = useState(initialCargo)
  const [candidatoId, setCandidatoId] = useState('')
  const [comparar, setComparar] = useState<EvolucaoCompararResponse | null>(null)
  const [loadingCmp, setLoadingCmp] = useState(false)
  const [erroCmp, setErroCmp] = useState<string | null>(null)
  const [busca, setBusca] = useState('')
  const [visiveis, setVisiveis] = useState(PAGE_SIZE)
  /** Nome por padrão — ordenar por Δ desc escondia quedas/iguais na 1ª página. */
  const [sortKey, setSortKey] = useState<SortKey>('nome')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [filtroVariacao, setFiltroVariacao] = useState<'todos' | 'alta' | 'queda' | 'igual'>('todos')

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
      })
      .catch((e: unknown) => {
        if (!alive) return
        setComparar(null)
        setErroCmp(e instanceof Error ? e.message : 'Falha na comparação')
      })
      .finally(() => {
        if (alive) setLoadingCmp(false)
      })
    return () => {
      alive = false
    }
  }, [candidatoId])

  const candidatosTodos = useMemo(
    () => (payload ? listarCandidatos2026(payload) : []),
    [payload],
  )
  const cargos = useMemo(() => {
    const set = new Set(candidatosTodos.map((c) => c.cargo).filter(Boolean))
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [candidatosTodos])
  const candidatos = useMemo(() => {
    if (!cargo) return candidatosTodos
    return candidatosTodos.filter((c) => c.cargo === cargo)
  }, [candidatosTodos, cargo])

  const candidato2026 = candidatos.find((c) => c.id === candidatoId) ?? null

  const municipiosOrdenados = useMemo(() => {
    if (!comparar) return []
    const q = busca.trim().toLowerCase()
    let base = !q
      ? [...comparar.municipios]
      : comparar.municipios.filter((m) => m.nome.toLowerCase().includes(q))
    if (filtroVariacao === 'alta') base = base.filter((m) => m.delta > 0)
    else if (filtroVariacao === 'queda') base = base.filter((m) => m.delta < 0)
    else if (filtroVariacao === 'igual') base = base.filter((m) => m.delta === 0)
    const dir = sortDir === 'asc' ? 1 : -1
    base.sort((a, b) => {
      if (sortKey === 'nome') return dir * a.nome.localeCompare(b.nome, 'pt-BR')
      if (sortKey === 'pct') {
        const av = a.pct ?? (a.votos2026 > 0 ? Number.POSITIVE_INFINITY : 0)
        const bv = b.pct ?? (b.votos2026 > 0 ? Number.POSITIVE_INFINITY : 0)
        // Em queda: maior % de perda = mais negativo primeiro (inverte o sentido algébrico).
        const pctDir = filtroVariacao === 'queda' ? -dir : dir
        return pctDir * (av - bv) || b.delta - a.delta
      }
      if (sortKey === 'delta') {
        // Em queda: −3745 é “maior” que −5 → inverte a ordem numérica.
        const deltaDir = filtroVariacao === 'queda' ? -dir : dir
        return deltaDir * (a.delta - b.delta) || a.nome.localeCompare(b.nome, 'pt-BR')
      }
      return dir * (a[sortKey] - b[sortKey]) || a.nome.localeCompare(b.nome, 'pt-BR')
    })
    return base
  }, [busca, comparar, filtroVariacao, sortDir, sortKey])

  const lista = municipiosOrdenados.slice(0, visiveis)
  const maxBar = Math.max(
    1,
    ...lista.map((m) => Math.max(m.votos2022, m.votos2024, m.votos2026)),
  )

  const resumo = useMemo(() => {
    if (!comparar) return null
    const v26 = comparar.candidato2026.totalVotos
    const v22 = comparar.match2022?.candidato.totalVotos ?? 0
    const v24 = comparar.match2024?.candidato.totalVotos ?? 0
    const delta22 = v26 - v22
    const pct22 = v22 > 0 ? (delta22 / v22) * 100 : null
    const delta24 = v26 - v24
    const pct24 = v24 > 0 ? (delta24 / v24) * 100 : null
    let ganhou = 0
    let perdeu = 0
    for (const m of comparar.municipios) {
      if (m.delta > 0) ganhou++
      else if (m.delta < 0) perdeu++
    }
    return { v26, v22, v24, delta22, pct22, delta24, pct24, ganhou, perdeu }
  }, [comparar])

  function ordenar(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortKey(key)
      setSortDir(key === 'nome' ? 'asc' : 'desc')
    }
  }

  function SortBtn({
    label,
    k,
    align = 'left',
  }: {
    label: string
    k: SortKey
    align?: 'left' | 'right'
  }) {
    const active = sortKey === k
    const Icon = !active ? ArrowUpDown : sortDir === 'asc' ? ArrowUp : ArrowDown
    return (
      <button
        type="button"
        onClick={() => ordenar(k)}
        className={`inline-flex items-center gap-1.5 uppercase tracking-wide transition hover:text-graphite ${
          align === 'right' ? 'flex-row-reverse' : ''
        } ${active ? 'text-graphite' : 'text-ck-muted'}`}
      >
        {label}
        <Icon className={`h-3.5 w-3.5 ${active ? 'text-yellow' : 'opacity-50'}`} />
      </button>
    )
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-graphite/10 bg-white px-6 py-16 text-center shadow-ck">
        <p className="text-sm text-ck-muted">Carregando evolução…</p>
      </div>
    )
  }

  if (erro || !payload) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-sm text-red-700">
        {erro || 'Payload indisponível.'}
      </div>
    )
  }

  const m22 = comparar?.match2022 ?? null
  const m24 = comparar?.match2024 ?? null

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ck-muted">
            Evolução
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-graphite sm:text-2xl">
            2022 → 2024 → 2026
          </h2>
          <p className="mt-1 text-sm text-ck-muted">
            Trajetória do candidato nas três últimas eleições, município a município.
          </p>
        </div>
        <div className="grid w-full gap-3 sm:grid-cols-2 lg:max-w-xl">
          <label className="relative block min-w-0">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-ck-muted">
              Cargo
            </span>
            <Briefcase className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 text-ck-muted" />
            <select
              value={cargo}
              onChange={(e) => {
                setCargo(e.target.value)
                setCandidatoId('')
              }}
              className={selectClass}
            >
              <option value="">Todos os cargos</option>
              {cargos.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="relative block min-w-0">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-ck-muted">
              Candidato
            </span>
            <UserRound className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 text-ck-muted" />
            <select
              value={candidatoId}
              onChange={(e) => setCandidatoId(e.target.value)}
              className={`${selectClass} ${candidatoId ? 'border-yellow bg-white' : ''}`}
            >
              <option value="">Selecione…</option>
              {candidatos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome} ({c.numero})
                  {!cargo ? ` — ${c.cargo}` : ''}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {!candidatoId ? (
        <div className="rounded-2xl border border-dashed border-graphite/15 bg-white px-6 py-16 text-center shadow-ck">
          <p className="text-sm font-medium text-graphite">Escolha um candidato</p>
          <p className="mt-1 text-[13px] text-ck-muted">
            Pareamos por nome de urna / nome civil em 2022 (gerais) e 2024 (municipais).
          </p>
        </div>
      ) : loadingCmp ? (
        <div className="rounded-2xl border border-graphite/8 bg-white px-6 py-16 text-center shadow-ck">
          <p className="text-sm text-ck-muted">Comparando 2022, 2024 e 2026…</p>
        </div>
      ) : erroCmp ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-sm text-red-700">
          {erroCmp}
        </div>
      ) : comparar && candidato2026 && resumo ? (
        <>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            <section className="relative overflow-hidden rounded-2xl bg-graphite p-5 text-white shadow-ck">
              <div className="relative flex items-center gap-4">
                <div className="relative shrink-0">
                  <CandidatoAvatar
                    nome={candidato2026.nome}
                    sq={candidato2026.sq}
                    size="xl"
                    className="ring-2 ring-yellow/80"
                  />
                  <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-yellow text-graphite shadow">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50">
                    Evolução do candidato
                  </p>
                  <h3 className="truncate text-[20px] font-bold tracking-tight">
                    {nomeProprio(candidato2026.nome)}
                  </h3>
                  <p className="mt-0.5 text-[13px] text-white/60">
                    {candidato2026.partido ? `${candidato2026.partido} · ` : ''}
                    nº {candidato2026.numero} em 2026
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <ChipAno
                      ano="2022"
                      match={m22}
                      fallback="—"
                    />
                    <ChipAno
                      ano="2024"
                      match={m24}
                      fallback="—"
                    />
                    <span className="inline-flex items-center rounded-full bg-yellow px-2.5 py-1 text-[11px] font-bold text-graphite">
                      <span className="mr-1.5 opacity-70">2026</span>
                      {abreviarCargo(candidato2026.cargo)} · nº {candidato2026.numero}
                    </span>
                  </div>
                  <div className="mt-2.5 space-y-1 text-[12px] text-white/55">
                    {m22 ? (
                      <p>
                        2022: {nomeProprio(m22.candidato.urna)} · {rotuloMotivo(m22.motivo)}
                      </p>
                    ) : (
                      <p className="text-white/40">Sem correspondente em 2022</p>
                    )}
                    {m24 ? (
                      <p>
                        2024: {nomeProprio(m24.candidato.urna)} · {rotuloMotivo(m24.motivo)}
                      </p>
                    ) : (
                      <p className="text-white/40">Sem correspondente em 2024</p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <MetricCard
                label="Votos 2022"
                value={m22 ? formatarVotos2026(resumo.v22) : '—'}
                sub={m22 ? abreviarCargo(m22.candidato.cargo) : undefined}
              />
              <MetricCard
                label="Votos 2024"
                value={m24 ? formatarVotos2026(resumo.v24) : '—'}
                sub={m24 ? abreviarCargo(m24.candidato.cargo) : undefined}
              />
              <MetricCard
                label="Votos 2026"
                value={formatarVotos2026(resumo.v26)}
                highlight
                sub={abreviarCargo(candidato2026.cargo)}
              />
              <MetricCard
                label="Δ vs 2022"
                value={m22 ? formatarDeltaVotos(resumo.delta22) : '—'}
                tone={resumo.delta22 > 0 ? 'up' : resumo.delta22 < 0 ? 'down' : 'flat'}
                sub={m22 ? formatarDeltaPct(resumo.pct22) : undefined}
              />
              <MetricCard
                label="Δ vs 2024"
                value={m24 ? formatarDeltaVotos(resumo.delta24) : '—'}
                tone={resumo.delta24 > 0 ? 'up' : resumo.delta24 < 0 ? 'down' : 'flat'}
                sub={m24 ? formatarDeltaPct(resumo.pct24) : undefined}
              />
              <MetricCard
                label="Municípios +"
                value={formatarVotos2026(resumo.ganhou)}
                sub={`${formatarVotos2026(resumo.perdeu)} com queda`}
              />
            </div>
          </div>

          {(m22 || m24) && (
            <section className="rounded-2xl border border-graphite/8 bg-white p-4 shadow-ck sm:p-5">
              <h3 className="text-[15px] font-bold text-graphite">Desempenho geral</h3>
              <p className="text-[12px] text-ck-muted">
                Totais nominais · 2024 é eleição municipal (prefeito/vereador)
              </p>
              <div className="mt-5 space-y-4">
                {m22 ? (
                  <BarraAno
                    ano="2022"
                    cargo={m22.candidato.cargo}
                    votos={resumo.v22}
                    max={Math.max(resumo.v22, resumo.v24, resumo.v26)}
                    cor="#8B929B"
                  />
                ) : null}
                {m24 ? (
                  <BarraAno
                    ano="2024"
                    cargo={m24.candidato.cargo}
                    votos={resumo.v24}
                    max={Math.max(resumo.v22, resumo.v24, resumo.v26)}
                    cor="#5C7C9A"
                  />
                ) : null}
                <BarraAno
                  ano="2026"
                  cargo={candidato2026.cargo}
                  votos={resumo.v26}
                  max={Math.max(resumo.v22, resumo.v24, resumo.v26)}
                  cor="#F2B900"
                />
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {m22 ? (
                  <Insight
                    icon={resumo.delta22 >= 0 ? TrendingUp : TrendingDown}
                    text={`${resumo.delta22 >= 0 ? 'Crescimento' : 'Queda'} de ${formatarDeltaVotos(Math.abs(resumo.delta22))} votos vs 2022.`}
                  />
                ) : (
                  <Insight icon={Minus} text="Sem base 2022 para comparar." />
                )}
                {m24 ? (
                  <Insight
                    icon={resumo.delta24 >= 0 ? TrendingUp : TrendingDown}
                    text={`${resumo.delta24 >= 0 ? 'Crescimento' : 'Queda'} de ${formatarDeltaVotos(Math.abs(resumo.delta24))} votos vs 2024.`}
                  />
                ) : (
                  <Insight icon={Minus} text="Sem base 2024 para comparar." />
                )}
                <Insight
                  icon={TrendingUp}
                  text={`À frente em ${formatarVotos2026(resumo.ganhou)} municípios na variação principal.`}
                />
              </div>
            </section>
          )}

          <section className="space-y-3">
            <div className="flex flex-col gap-3 rounded-2xl border border-graphite/8 bg-white p-4 shadow-ck sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-[15px] font-bold text-graphite">Variação por município</h3>
                  <p className="text-[12px] text-ck-muted">
                    {comparar.municipios.length} municípios ·{' '}
                    <span className="text-emerald-700">{resumo?.ganhou ?? 0} alta</span>
                    {' · '}
                    <span className="text-red-700">{resumo?.perdeu ?? 0} queda</span>
                    {' · '}
                    {(comparar.municipios.length - (resumo?.ganhou ?? 0) - (resumo?.perdeu ?? 0))}{' '}
                    iguais
                  </p>
                </div>
                <div className="relative w-full sm:max-w-[280px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ck-muted" />
                  <input
                    value={busca}
                    onChange={(e) => {
                      setBusca(e.target.value)
                      setVisiveis(PAGE_SIZE)
                    }}
                    placeholder="Buscar município…"
                    className="h-10 w-full rounded-xl border border-graphite/10 bg-[#f7f8f9] py-2 pl-9 pr-3 text-[13px] outline-none transition focus:border-yellow focus:bg-white"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div
                  role="group"
                  aria-label="Filtrar variação"
                  className="flex flex-wrap gap-1.5"
                >
                  {(
                    [
                      { id: 'todos', label: 'Todos' },
                      { id: 'alta', label: 'Em alta' },
                      { id: 'queda', label: 'Em queda' },
                      { id: 'igual', label: 'Iguais' },
                    ] as const
                  ).map((op) => (
                    <button
                      key={op.id}
                      type="button"
                      aria-pressed={filtroVariacao === op.id}
                      onClick={() => {
                        setFiltroVariacao(op.id)
                        setVisiveis(PAGE_SIZE)
                      }}
                      className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${
                        filtroVariacao === op.id
                          ? 'bg-graphite text-white'
                          : 'bg-[#f0f1f3] text-ck-muted hover:text-graphite'
                      }`}
                    >
                      {op.label}
                    </button>
                  ))}
                </div>
                <div
                  role="group"
                  aria-label="Ordenar por variação"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <span className="mr-0.5 text-[11px] font-medium text-ck-muted">Ordenar</span>
                  <button
                    type="button"
                    aria-pressed={sortKey === 'nome'}
                    onClick={() => {
                      setSortKey('nome')
                      setSortDir('asc')
                      setVisiveis(PAGE_SIZE)
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${
                      sortKey === 'nome'
                        ? 'bg-yellow text-graphite'
                        : 'bg-[#f0f1f3] text-ck-muted hover:text-graphite'
                    }`}
                  >
                    Nome
                  </button>
                  <button
                    type="button"
                    aria-pressed={sortKey === 'delta' && sortDir === 'desc'}
                    onClick={() => {
                      setSortKey('delta')
                      setSortDir('desc')
                      setVisiveis(PAGE_SIZE)
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${
                      sortKey === 'delta' && sortDir === 'desc'
                        ? 'bg-yellow text-graphite'
                        : 'bg-[#f0f1f3] text-ck-muted hover:text-graphite'
                    }`}
                  >
                    <ArrowDown className="h-3 w-3" />
                    {filtroVariacao === 'queda' ? 'Maior queda' : 'Maior → menor'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={sortKey === 'delta' && sortDir === 'asc'}
                    onClick={() => {
                      setSortKey('delta')
                      setSortDir('asc')
                      setVisiveis(PAGE_SIZE)
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${
                      sortKey === 'delta' && sortDir === 'asc'
                        ? 'bg-yellow text-graphite'
                        : 'bg-[#f0f1f3] text-ck-muted hover:text-graphite'
                    }`}
                  >
                    <ArrowUp className="h-3 w-3" />
                    {filtroVariacao === 'queda' ? 'Menor queda' : 'Menor → maior'}
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-graphite/8 bg-white shadow-ck md:hidden">
              {lista.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-ck-muted">Nenhum município.</p>
              ) : (
                <ul>
                  {lista.map((m, i) => (
                    <li
                      key={m.codigo}
                      className="border-b border-graphite/[0.06] px-4 py-3 last:border-0"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold leading-tight text-graphite">
                            <span className="mr-2 tabular-nums text-ck-muted">{i + 1}.</span>
                            {m.nome}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-tight text-ck-muted">
                            <span className="font-bold text-graphite">2022:</span>{' '}
                            {formatarVotos2026(m.votos2022)} ·{' '}
                            <span className="font-bold text-graphite">2024:</span>{' '}
                            {formatarVotos2026(m.votos2024)} ·{' '}
                            <span className="font-bold text-graphite">2026:</span>{' '}
                            {formatarVotos2026(m.votos2026)}
                          </p>
                        </div>
                        <DeltaBadge delta={m.delta} pct={m.pct} />
                      </div>
                      <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-[#eceef0]">
                        <div
                          className="h-full bg-[#8B929B]"
                          style={{ width: `${(m.votos2022 / maxBar) * 33}%` }}
                        />
                        <div
                          className="h-full bg-[#5C7C9A]"
                          style={{ width: `${(m.votos2024 / maxBar) * 33}%` }}
                        />
                        <div
                          className="h-full bg-yellow"
                          style={{ width: `${(m.votos2026 / maxBar) * 34}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {municipiosOrdenados.length > visiveis ? (
                <div className="flex justify-center border-t border-graphite/8 px-4 py-4">
                  <button
                    type="button"
                    onClick={() => setVisiveis((n) => n + PAGE_SIZE)}
                    className="inline-flex h-10 items-center rounded-full bg-graphite px-5 text-[13px] font-semibold text-white"
                  >
                    Carregar mais
                  </button>
                </div>
              ) : null}
            </div>

            <div className="hidden overflow-hidden rounded-2xl border border-graphite/8 bg-white shadow-ck md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-graphite/8 bg-[#f7f8f9] text-[11px] font-semibold tracking-wide">
                      <th className="px-4 py-3.5 text-ck-muted">#</th>
                      <th className="px-4 py-3.5">
                        <SortBtn label="Município" k="nome" />
                      </th>
                      <th className="px-4 py-3.5 text-right">
                        <SortBtn label="2022" k="votos2022" align="right" />
                      </th>
                      <th className="px-4 py-3.5 text-right">
                        <SortBtn label="2024" k="votos2024" align="right" />
                      </th>
                      <th className="px-4 py-3.5 text-right">
                        <SortBtn label="2026" k="votos2026" align="right" />
                      </th>
                      <th className="px-4 py-3.5">Distribuição</th>
                      <th className="px-4 py-3.5 text-right">
                        <SortBtn label="Δ 22→26" k="delta" align="right" />
                      </th>
                      <th className="px-4 py-3.5 text-right">
                        <SortBtn label="Δ %" k="pct" align="right" />
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {lista.map((m, i) => (
                      <tr
                        key={m.codigo}
                        className="border-b border-graphite/[0.06] last:border-0 hover:bg-[#fafafa]"
                      >
                        <td className="px-4 py-2.5 tabular-nums text-ck-muted">{i + 1}</td>
                        <td className="px-4 py-2.5 font-medium text-graphite">{m.nome}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-ck-muted">
                          {formatarVotos2026(m.votos2022)}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-ck-muted">
                          {formatarVotos2026(m.votos2024)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-graphite">
                          {formatarVotos2026(m.votos2026)}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex h-1.5 w-full max-w-[160px] overflow-hidden rounded-full bg-[#eceef0]">
                            <div
                              className="h-full bg-[#8B929B]"
                              style={{ width: `${(m.votos2022 / maxBar) * 33}%` }}
                            />
                            <div
                              className="h-full bg-[#5C7C9A]"
                              style={{ width: `${(m.votos2024 / maxBar) * 33}%` }}
                            />
                            <div
                              className="h-full bg-yellow"
                              style={{ width: `${(m.votos2026 / maxBar) * 34}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <DeltaBadge delta={m.delta} pct={null} compact />
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-ck-muted">
                          {formatarDeltaPct(m.pct)}
                        </td>
                      </tr>
                    ))}
                    {lista.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-12 text-center text-ck-muted">
                          Nenhum município encontrado.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              {municipiosOrdenados.length > visiveis ? (
                <div className="flex justify-center border-t border-graphite/8 px-4 py-4">
                  <button
                    type="button"
                    onClick={() => setVisiveis((n) => n + PAGE_SIZE)}
                    className="inline-flex h-10 items-center rounded-full bg-graphite px-5 text-[13px] font-semibold text-white"
                  >
                    Carregar mais
                  </button>
                </div>
              ) : null}
            </div>
          </section>
        </>
      ) : null}
    </div>
  )
}

function ChipAno({
  ano,
  match,
  fallback,
}: {
  ano: string
  match: MatchAnoResumo | null
  fallback: string
}) {
  return (
    <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/90 ring-1 ring-white/15">
      <span className="mr-1.5 text-white/45">{ano}</span>
      {match
        ? `${abreviarCargo(match.candidato.cargo)} · nº ${match.candidato.numero}`
        : fallback}
    </span>
  )
}

function MetricCard({
  label,
  value,
  sub,
  highlight,
  tone,
}: {
  label: string
  value: string
  sub?: string
  highlight?: boolean
  tone?: 'up' | 'down' | 'flat'
}) {
  return (
    <div
      className={`rounded-2xl border border-graphite/8 bg-white p-3.5 shadow-ck sm:p-4 ${
        highlight ? 'ring-1 ring-yellow/40' : ''
      }`}
    >
      <p className="text-[11px] font-medium text-ck-muted">{label}</p>
      <p
        className={`mt-1.5 text-[1.25rem] font-bold tabular-nums tracking-tight ${
          tone === 'up'
            ? 'text-emerald-600'
            : tone === 'down'
              ? 'text-red-600'
              : 'text-graphite'
        }`}
      >
        {value}
      </p>
      {sub ? <p className="mt-0.5 text-[11px] text-ck-muted">{sub}</p> : null}
    </div>
  )
}

function BarraAno({
  ano,
  cargo,
  votos,
  max,
  cor,
}: {
  ano: string
  cargo: string
  votos: number
  max: number
  cor: string
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[12px]">
        <span className="min-w-0 font-semibold text-graphite">
          {ano}
          <span className="ml-1.5 font-medium text-ck-muted">· {abreviarCargo(cargo)}</span>
        </span>
        <span className="shrink-0 tabular-nums text-ck-muted">
          {formatarVotos2026(votos)} votos
        </span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-[#eceef0]">
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${max ? (votos / max) * 100 : 0}%`, backgroundColor: cor }}
        />
      </div>
    </div>
  )
}

function Insight({
  icon: Icon,
  text,
}: {
  icon: typeof TrendingUp
  text: string
}) {
  return (
    <div className="flex gap-3 rounded-xl bg-[#f7f8f9] px-3 py-3 text-[13px] leading-snug text-graphite">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-yellow text-graphite">
        <Icon className="h-4 w-4" />
      </span>
      <span className="pt-1 font-medium">{text}</span>
    </div>
  )
}

function DeltaBadge({
  delta,
  pct,
  compact,
}: {
  delta: number
  pct: number | null
  compact?: boolean
}) {
  const up = delta > 0
  const down = delta < 0
  const Icon = up ? ArrowUp : down ? ArrowDown : Minus
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
        up
          ? 'bg-emerald-50 text-emerald-700'
          : down
            ? 'bg-red-50 text-red-700'
            : 'bg-[#eceef0] text-ck-muted'
      }`}
    >
      <Icon className="h-3 w-3" />
      {formatarDeltaVotos(delta)}
      {!compact && pct != null ? (
        <span className="font-medium opacity-80">{formatarDeltaPct(pct)}</span>
      ) : null}
    </span>
  )
}
