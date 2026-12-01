'use client'

import Link from 'next/link'
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Briefcase,
  Building2,
  Check,
  History,
  MapPin,
  Users,
  Vote,
} from 'lucide-react'
import {
  candidatoTemHistorico,
  contarSituacoesHistorico,
  formatarPctCidade,
  formatarVotosPainel,
  isSituacaoEleito,
  limparNomeUrna,
  pctCidadeNoTotal,
  siglaSituacao,
  type AnoPartidoPainel,
  type PainelCidadeCandidato,
  type PainelCidadeDetalhe,
  type PainelCidadeMunicipioOpcao,
  type PainelCidadePartido,
  type PainelEleicaoHistorico,
  type PainelHistoricoMatch,
} from '@/lib/painel-cidade'
import { abreviarCargo, nomeProprio } from '@/lib/comparativo-ui'
import { partidosIguais } from '@/lib/partidos-tse'
import {
  fetchMunicipiosPainel,
  fetchPainelCidade,
} from '@/lib/services/painel-cidade'
import { CandidatoAvatar } from '@/components/candidato-avatar'

const POR_PAGINA = 12

const selectClass =
  'h-11 w-full appearance-none rounded-xl border border-graphite/10 bg-[#f7f8f9] py-2 pl-10 pr-3 text-sm font-medium text-graphite outline-none transition focus:border-yellow focus:bg-white'

const LEGENDA_SITUACAO = [
  { sigla: 'E', label: 'Eleito', cls: 'bg-yellow-soft text-graphite' },
  { sigla: 'S', label: 'Suplente', cls: 'bg-emerald-50 text-emerald-800' },
  { sigla: 'N', label: 'Não eleito', cls: 'bg-[#f0f1f3] text-ck-muted' },
] as const

function rotuloSituacao(sigla: 'E' | 'S' | 'N' | '—'): string {
  if (sigla === 'E') return 'Eleito'
  if (sigla === 'S') return 'Suplente'
  if (sigla === 'N') return 'Não eleito'
  return 'Sem situação'
}

function SituacaoPill({ situacao }: { situacao: string }) {
  const s = siglaSituacao(situacao)
  if (s.sigla === '—') {
    return <span className="text-[11px] text-ck-muted">—</span>
  }
  const cls =
    s.tom === 'amarelo'
      ? 'bg-yellow-soft text-graphite'
      : s.tom === 'verde'
        ? 'bg-emerald-50 text-emerald-800'
        : 'bg-[#f0f1f3] text-ck-muted'
  const titulo = [rotuloSituacao(s.sigla), situacao].filter(Boolean).join(' · ')
  return (
    <span
      title={titulo}
      className={`inline-flex min-w-[1.1rem] justify-center rounded px-1 py-px text-[9px] font-bold leading-4 ${cls}`}
    >
      {s.sigla}
    </span>
  )
}

function LegendaSituacao() {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-1">
      <div
        className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ck-muted"
        aria-label="Legenda da situação do candidato"
      >
        <span className="font-semibold uppercase tracking-wide text-ck-muted/80">Situação</span>
        {LEGENDA_SITUACAO.map((item) => (
          <span key={item.sigla} className="inline-flex items-center gap-1.5">
            <span
              className={`inline-flex min-w-[1.1rem] justify-center rounded px-1 py-px text-[9px] font-bold leading-4 ${item.cls}`}
            >
              {item.sigla}
            </span>
            <span>{item.label}</span>
          </span>
        ))}
      </div>
      <div
        className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ck-muted"
        aria-label="Legenda de histórico eleitoral"
      >
        <span className="font-semibold uppercase tracking-wide text-ck-muted/80">Histórico</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="relative inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#e8eaec] ring-2 ring-yellow">
            <span className="absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-yellow ring-1 ring-white" />
          </span>
          <span>já concorreu · duplo clique na linha para detalhar</span>
        </span>
      </div>
    </div>
  )
}

function chaveCandidato(item: PainelCidadeCandidato): string {
  return `${item.ano}-${item.cargo}-${item.numero}-${item.sq || item.urna}`
}

function MotivoHistorico({ motivo }: { motivo: PainelHistoricoMatch['motivo'] }) {
  if (motivo === 'civil') return <>nome civil</>
  if (motivo === 'urna') return <>nome de urna</>
  return <>nome</>
}

function resumoContagem(c: ReturnType<typeof contarSituacoesHistorico>): string {
  const partes: string[] = []
  if (c.eleito > 0) partes.push(`${c.eleito} eleito${c.eleito > 1 ? 's' : ''}`)
  if (c.suplente > 0) partes.push(`${c.suplente} suplente${c.suplente > 1 ? 's' : ''}`)
  if (c.naoEleito > 0) {
    partes.push(`${c.naoEleito} não eleito${c.naoEleito > 1 ? 's' : ''}`)
  }
  if (c.semSituacao > 0) {
    partes.push(`${c.semSituacao} sem situação`)
  }
  return partes.join(' · ')
}

function LinhaEleicaoHistorico({ e }: { e: PainelEleicaoHistorico }) {
  return (
    <div
      className={`rounded-xl border px-3 py-2.5 ${
        e.atual ? 'border-yellow/40 bg-white' : 'border-graphite/8 bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wide text-ck-muted">
            {e.ano}
            {e.atual ? ' · atual' : ''}
          </p>
          <p className="mt-1 truncate text-[12px] font-semibold text-graphite">
            {nomeProprio(e.urna)}
          </p>
          <p className="mt-0.5 text-[11px] text-ck-muted">
            {abreviarCargo(e.cargo)} · nº {e.numero} · {formatarVotosPainel(e.votos)}{' '}
            votos na cidade
            {e.motivo ? (
              <>
                {' '}
                · <MotivoHistorico motivo={e.motivo} />
              </>
            ) : null}
          </p>
        </div>
        <SituacaoPill situacao={e.situacao} />
      </div>
    </div>
  )
}

function GavetaHistorico({ item }: { item: PainelCidadeCandidato }) {
  const h = item.historico
  if (!h) return null
  const eleicoes = h.eleicoes?.length
    ? h.eleicoes
    : ([
        {
          ano: item.ano,
          cargo: item.cargo,
          numero: item.numero,
          urna: item.urna,
          votos: item.votos,
          situacao: item.situacao || '',
          atual: true,
        },
        h.match2024
          ? {
              ano: '2024' as const,
              cargo: h.match2024.cargo,
              numero: h.match2024.numero,
              urna: h.match2024.urna,
              votos: h.match2024.votos,
              situacao: h.match2024.situacao || '',
              motivo: h.match2024.motivo,
            }
          : null,
        h.match2022
          ? {
              ano: '2022' as const,
              cargo: h.match2022.cargo,
              numero: h.match2022.numero,
              urna: h.match2022.urna,
              votos: h.match2022.votos,
              situacao: h.match2022.situacao || '',
              motivo: h.match2022.motivo,
            }
          : null,
      ].filter(Boolean) as PainelEleicaoHistorico[])
  const contagem = contarSituacoesHistorico(eleicoes)
  const detalheContagem = resumoContagem(contagem)
  const hrefEvolucao = `/app/evolucao?cargo=${encodeURIComponent(item.cargo)}&numero=${encodeURIComponent(item.numero)}`

  return (
    <div className="space-y-2.5 bg-[#f7f8f9] px-3 py-3 xl:px-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wide text-ck-muted">
            Histórico eleitoral
          </p>
          <p className="mt-0.5 text-[12px] text-graphite">
            <span className="font-semibold tabular-nums">{contagem.total}</span>
            {contagem.total === 1 ? ' eleição disputada' : ' eleições disputadas'}
            {detalheContagem ? (
              <span className="text-ck-muted"> · {detalheContagem}</span>
            ) : null}
          </p>
        </div>
        <Link
          href={hrefEvolucao}
          className="inline-flex items-center gap-1 rounded-full border border-graphite/12 bg-white px-2.5 py-1 text-[11px] font-semibold text-graphite transition hover:border-yellow hover:bg-yellow-soft"
          onClick={(e) => e.stopPropagation()}
        >
          <History className="h-3 w-3 text-yellow" />
          Abrir em Evolução
        </Link>
      </div>
      <div className="flex flex-col gap-2">
        {eleicoes.map((e) => (
          <LinhaEleicaoHistorico key={`${e.ano}-${e.cargo}-${e.numero}`} e={e} />
        ))}
      </div>
    </div>
  )
}

function MetricCard({
  label,
  value,
  icon: Icon,
  sub,
}: {
  label: string
  value: string
  icon: typeof Vote
  sub?: string
}) {
  return (
    <div className="rounded-2xl border border-graphite/8 bg-white p-3.5 shadow-ck sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium text-ck-muted">{label}</p>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-yellow-soft text-graphite">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p
        className="mt-2 min-w-0 truncate text-[1.05rem] font-bold leading-snug tracking-tight text-graphite sm:text-[1.15rem]"
        title={value}
      >
        {value}
      </p>
      {sub ? <p className="mt-0.5 truncate text-[11px] tabular-nums text-ck-muted">{sub}</p> : null}
    </div>
  )
}

function Paginacao({
  pagina,
  total,
  porPagina,
  onPagina,
}: {
  pagina: number
  total: number
  porPagina: number
  onPagina: (p: number) => void
}) {
  const pages = Math.max(1, Math.ceil(total / porPagina))
  if (pages <= 1) return null
  return (
    <div className="flex items-center justify-between gap-1.5 border-t border-graphite/[0.06] px-2.5 py-1.5 text-[10px] xl:px-2">
      <span className="tabular-nums text-ck-muted">
        {total} · {pagina}/{pages}
      </span>
      <div className="flex gap-0.5">
        <button
          type="button"
          disabled={pagina <= 1}
          onClick={() => onPagina(pagina - 1)}
          className="rounded px-1.5 py-0.5 font-semibold text-graphite transition hover:bg-[#f0f1f3] disabled:opacity-35"
        >
          Ant.
        </button>
        <button
          type="button"
          disabled={pagina >= pages}
          onClick={() => onPagina(pagina + 1)}
          className="rounded px-1.5 py-0.5 font-semibold text-graphite transition hover:bg-[#f0f1f3] disabled:opacity-35"
        >
          Próx.
        </button>
      </div>
    </div>
  )
}

function QuadroShell({
  titulo,
  subtitulo,
  extra,
  children,
}: {
  titulo: string
  subtitulo?: string
  extra?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-graphite/8 bg-white shadow-ck xl:rounded-2xl">
      <header className="flex items-center justify-between gap-2 border-b border-graphite/8 bg-[#f7f8f9] px-2.5 py-2 xl:px-3 xl:py-2.5">
        <div className="min-w-0">
          <h3 className="truncate text-[11px] font-bold uppercase tracking-[0.04em] text-graphite xl:text-[12px]">
            {titulo}
          </h3>
          {subtitulo ? (
            <p className="mt-0.5 truncate text-[10px] tabular-nums text-ck-muted">{subtitulo}</p>
          ) : null}
        </div>
        {extra}
      </header>
      {children}
    </section>
  )
}

function QuadroCandidatos({
  titulo,
  itens,
  mostrarSituacao,
  mostrarPesoCidade,
  filtroPartido,
}: {
  titulo: string
  itens: PainelCidadeCandidato[]
  mostrarSituacao?: boolean
  /** % da cidade no total do candidato (deputados). */
  mostrarPesoCidade?: boolean
  filtroPartido: string | null
}) {
  const [pagina, setPagina] = useState(1)
  const [aberto, setAberto] = useState<string | null>(null)
  const filtrados = useMemo(() => {
    if (!filtroPartido) return itens
    return itens.filter((i) => partidosIguais(i.partido, filtroPartido))
  }, [itens, filtroPartido])

  useEffect(() => {
    setPagina(1)
    setAberto(null)
  }, [filtroPartido, itens])

  const visiveis = filtrados.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA)
  const totalVotos = filtrados.reduce((acc, i) => acc + i.votos, 0)
  const colSpan =
    3 + (mostrarPesoCidade ? 1 : 0) + (mostrarSituacao ? 1 : 0)

  function alternarHistorico(item: PainelCidadeCandidato) {
    if (!candidatoTemHistorico(item)) return
    const key = chaveCandidato(item)
    setAberto((atual) => (atual === key ? null : key))
  }

  return (
    <QuadroShell
      titulo={titulo}
      subtitulo={
        mostrarPesoCidade
          ? `${filtrados.length} · ${formatarVotosPainel(totalVotos)} votos · % = cidade no total do candidato`
          : `${filtrados.length} · ${formatarVotosPainel(totalVotos)} votos`
      }
    >
      {/* Mobile / tablet */}
      <ul className="xl:hidden">
        {visiveis.length === 0 ? (
          <li className="px-3 py-8 text-center text-[12px] text-ck-muted">Sem votos neste recorte</li>
        ) : (
          visiveis.map((item, i) => {
            const key = chaveCandidato(item)
            const nome = nomeProprio(limparNomeUrna(item.urna, item.numero) || item.urna)
            const pct = mostrarPesoCidade ? pctCidadeNoTotal(item.votos, item.votosTotal) : null
            const temHist = candidatoTemHistorico(item)
            const expandido = aberto === key
            return (
              <li key={key} className="border-b border-graphite/[0.06] last:border-0">
                <div
                  role={temHist ? 'button' : undefined}
                  tabIndex={temHist ? 0 : undefined}
                  onDoubleClick={() => alternarHistorico(item)}
                  onKeyDown={(e) => {
                    if (!temHist) return
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      alternarHistorico(item)
                    }
                  }}
                  className={`flex items-center gap-2 px-3 py-2 ${
                    temHist ? 'cursor-pointer' : ''
                  } ${expandido ? 'bg-yellow-soft/40' : ''}`}
                >
                  <span className="w-5 shrink-0 text-[13px] leading-none tabular-nums text-ck-muted">
                    {(pagina - 1) * POR_PAGINA + i + 1}.
                  </span>
                  <CandidatoAvatar
                    nome={nome}
                    sq={item.sq}
                    ano={item.ano}
                    size="xs"
                    marcadorHistorico={temHist}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-[14px] font-semibold leading-tight ${
                        temHist ? 'text-[#1a1b1d]' : 'text-graphite'
                      }`}
                    >
                      {nome}
                    </p>
                    <p className="truncate text-[12px] leading-tight text-ck-muted">
                      {item.partido || '—'} · {item.numero}
                      {pct != null ? ` · ${formatarPctCidade(pct)} do candidato` : ''}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[14px] font-semibold leading-tight tabular-nums text-graphite">
                      {formatarVotosPainel(item.votos)}
                    </p>
                    {mostrarSituacao ? <SituacaoPill situacao={item.situacao} /> : null}
                  </div>
                </div>
                {expandido ? <GavetaHistorico item={item} /> : null}
              </li>
            )
          })
        )}
      </ul>

      {/* Desktop */}
      <div className="hidden xl:block">
        <table className="w-full table-fixed text-left text-[13px]">
          <thead>
            <tr className="border-b border-graphite/8 bg-[#fafbfc] text-[11px] font-semibold uppercase tracking-wide text-ck-muted">
              <th className="px-2 py-1.5">Cand.</th>
              <th className="w-[3.4rem] px-1 py-1.5">Part.</th>
              <th className="w-[3.25rem] px-1 py-1.5 text-right">Votos</th>
              {mostrarPesoCidade ? (
                <th
                  className="w-[2.75rem] px-1 py-1.5 text-right"
                  title="Quanto esta cidade representa no total de votos do candidato no estado"
                >
                  %
                </th>
              ) : null}
              {mostrarSituacao ? (
                <th className="w-8 px-1 py-1.5 text-center" title="Situação: E eleito · S suplente · N não eleito">
                  Sit.
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {visiveis.length === 0 ? (
              <tr>
                <td colSpan={colSpan} className="px-2 py-8 text-center text-[11px] text-ck-muted">
                  Sem votos neste recorte
                </td>
              </tr>
            ) : (
              visiveis.map((item) => {
                const key = chaveCandidato(item)
                const nome = nomeProprio(limparNomeUrna(item.urna, item.numero) || item.urna)
                const pct = mostrarPesoCidade ? pctCidadeNoTotal(item.votos, item.votosTotal) : null
                const temHist = candidatoTemHistorico(item)
                const expandido = aberto === key
                return (
                  <Fragment key={key}>
                    <tr
                      onDoubleClick={() => alternarHistorico(item)}
                      title={temHist ? 'Duplo clique para ver histórico eleitoral' : undefined}
                      className={`border-t border-graphite/[0.06] ${
                        temHist ? 'cursor-pointer' : ''
                      } ${expandido ? 'bg-yellow-soft/50' : 'hover:bg-[#fafafa]'}`}
                    >
                      <td className="px-2 py-1">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <CandidatoAvatar
                            nome={nome}
                            sq={item.sq}
                            ano={item.ano}
                            size="xs"
                            marcadorHistorico={temHist}
                          />
                          <span
                            className={`min-w-0 truncate font-medium ${
                              temHist ? 'text-[#1a1b1d]' : 'text-graphite'
                            }`}
                            title={`${nome} · nº ${item.numero}`}
                          >
                            {nome}
                          </span>
                        </span>
                      </td>
                      <td
                        className="truncate px-1 py-1 text-[11px] text-ck-muted"
                        title={item.partido}
                      >
                        {item.partido || '—'}
                      </td>
                      <td className="px-1 py-1 text-right font-semibold tabular-nums text-graphite">
                        {formatarVotosPainel(item.votos)}
                      </td>
                      {mostrarPesoCidade ? (
                        <td
                          className={`px-1 py-1 text-right text-[12px] font-semibold tabular-nums ${
                            pct != null && pct >= 10 ? 'text-graphite' : 'text-ck-muted'
                          }`}
                          title={
                            pct != null
                              ? `${formatarPctCidade(pct)} dos votos do candidato vêm desta cidade`
                              : undefined
                          }
                        >
                          {pct != null ? formatarPctCidade(pct) : '—'}
                        </td>
                      ) : null}
                      {mostrarSituacao ? (
                        <td className="px-1 py-1 text-center">
                          <SituacaoPill situacao={item.situacao} />
                        </td>
                      ) : null}
                    </tr>
                    {expandido ? (
                      <tr className="border-b border-graphite/8">
                        <td colSpan={colSpan} className="p-0">
                          <GavetaHistorico item={item} />
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                )
              })
            )}
            {filtrados.length > 0 ? (
              <tr className="border-t border-graphite/10 bg-[#f7f8f9] font-bold">
                <td className="px-2 py-1.5 text-[11px] uppercase tracking-wide text-ck-muted">
                  Total
                </td>
                <td />
                <td className="px-1 py-1.5 text-right tabular-nums text-graphite">
                  {formatarVotosPainel(totalVotos)}
                </td>
                {mostrarPesoCidade ? <td /> : null}
                {mostrarSituacao ? <td /> : null}
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <Paginacao
        pagina={pagina}
        total={filtrados.length}
        porPagina={POR_PAGINA}
        onPagina={(p) => {
          setPagina(p)
          setAberto(null)
        }}
      />
    </QuadroShell>
  )
}

function QuadroPartidos({
  itens,
  ano,
  onAno,
  filtroPartido,
  onFiltrar,
}: {
  itens: PainelCidadePartido[]
  ano: AnoPartidoPainel
  onAno: (ano: AnoPartidoPainel) => void
  filtroPartido: string | null
  onFiltrar: (partido: string) => void
}) {
  const [pagina, setPagina] = useState(1)
  useEffect(() => {
    setPagina(1)
  }, [ano, itens])

  const visiveis = itens.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA)
  const totalVotos = itens.reduce((acc, i) => acc + i.votos, 0)
  const maxVotos = Math.max(1, ...itens.map((i) => i.votos), 0)

  return (
    <QuadroShell
      titulo="Por partido"
      subtitulo={`${itens.length} · ${formatarVotosPainel(totalVotos)}`}
      extra={
        <div
          role="group"
          aria-label="Eleição da votação por partido"
          className="flex shrink-0 rounded-md bg-white p-0.5 text-[10px] font-bold ring-1 ring-graphite/10"
        >
          {(['2024', '2026'] as const).map((opcao) => (
            <button
              key={opcao}
              type="button"
              aria-pressed={ano === opcao}
              onClick={() => onAno(opcao)}
              className={`rounded px-1.5 py-0.5 tabular-nums transition ${
                ano === opcao
                  ? 'bg-yellow text-graphite'
                  : 'text-ck-muted hover:text-graphite'
              }`}
            >
              {opcao}
            </button>
          ))}
        </div>
      }
    >
      <div className="flex items-center gap-2 border-b border-graphite/8 bg-[#fafbfc] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-ck-muted xl:px-2">
        <span className="w-[4.75rem] shrink-0 sm:w-[5.5rem]">Partido</span>
        <span className="min-w-0 flex-1">Share</span>
        <span className="w-11 shrink-0 text-right">%</span>
        <span className="w-[4.25rem] shrink-0 text-right">Votos</span>
        <span className="w-6 shrink-0 text-right" title="Eleitos">
          El.
        </span>
      </div>
      <ul>
        {visiveis.length === 0 ? (
          <li className="px-2.5 py-8 text-center text-[11px] text-ck-muted">Sem votos neste ano</li>
        ) : (
          visiveis.map((item) => {
            const ativo = partidosIguais(item.partido, filtroPartido)
            const pctTotal = totalVotos > 0 ? (item.votos / totalVotos) * 100 : 0
            const pctLabel = pctTotal.toLocaleString('pt-BR', {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            })
            return (
              <li key={item.partido} className="border-b border-graphite/[0.06] last:border-0">
                <button
                  type="button"
                  onClick={() => onFiltrar(item.partido)}
                  title={`${item.partido}: ${pctLabel}% dos votos · filtrar quadros`}
                  className={`flex w-full items-center gap-2 px-2.5 py-1.5 text-left transition xl:px-2 ${
                    ativo ? 'bg-yellow-soft/70' : 'hover:bg-[#fafafa]'
                  }`}
                >
                  <p className="w-[4.75rem] shrink-0 truncate text-[13px] font-semibold leading-tight text-graphite sm:w-[5.5rem]">
                    {item.partido}
                  </p>
                  <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#eceef0]">
                    <div
                      className={`h-full rounded-full ${ativo ? 'bg-graphite' : 'bg-yellow'}`}
                      style={{ width: `${Math.max(4, (item.votos / maxVotos) * 100)}%` }}
                    />
                  </div>
                  <span className="w-11 shrink-0 text-right text-[11px] font-semibold leading-tight tabular-nums text-ck-muted">
                    {pctLabel}%
                  </span>
                  <p className="w-[4.25rem] shrink-0 text-right text-[13px] font-semibold leading-tight tabular-nums text-graphite">
                    {formatarVotosPainel(item.votos)}
                  </p>
                  <span className="w-6 shrink-0 text-right text-[11px] leading-tight tabular-nums text-ck-muted">
                    {item.eleitos > 0 ? item.eleitos : '—'}
                  </span>
                </button>
              </li>
            )
          })
        )}
      </ul>
      <Paginacao
        pagina={pagina}
        total={itens.length}
        porPagina={POR_PAGINA}
        onPagina={setPagina}
      />
      {filtroPartido ? (
        <div className="border-t border-graphite/[0.06] px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => onFiltrar(filtroPartido)}
            className="text-[10px] font-medium text-ck-muted underline-offset-2 hover:text-graphite hover:underline"
          >
            Limpar · {filtroPartido}
          </button>
        </div>
      ) : null}
    </QuadroShell>
  )
}

export function PainelCidadePanel() {
  const [municipios, setMunicipios] = useState<PainelCidadeMunicipioOpcao[]>([])
  const [loadingLista, setLoadingLista] = useState(true)
  const [erroLista, setErroLista] = useState<string | null>(null)
  const [municipioNome, setMunicipioNome] = useState('')
  const [detalhe, setDetalhe] = useState<PainelCidadeDetalhe | null>(null)
  const [loadingDetalhe, setLoadingDetalhe] = useState(false)
  const [erroDetalhe, setErroDetalhe] = useState<string | null>(null)
  const [anoPartido, setAnoPartido] = useState<AnoPartidoPainel>('2026')
  const [filtroPartido, setFiltroPartido] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    setLoadingLista(true)
    fetchMunicipiosPainel()
      .then((lista) => {
        if (!alive) return
        setMunicipios(lista)
      })
      .catch((e: unknown) => {
        if (!alive) return
        setErroLista(e instanceof Error ? e.message : 'Falha ao listar municípios')
      })
      .finally(() => {
        if (alive) setLoadingLista(false)
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!municipioNome) {
      setDetalhe(null)
      setErroDetalhe(null)
      return
    }
    let alive = true
    setLoadingDetalhe(true)
    setErroDetalhe(null)
    setFiltroPartido(null)
    fetchPainelCidade(municipioNome)
      .then((data) => {
        if (!alive) return
        setDetalhe(data)
      })
      .catch((e: unknown) => {
        if (!alive) return
        setDetalhe(null)
        setErroDetalhe(e instanceof Error ? e.message : 'Falha ao carregar a cidade')
      })
      .finally(() => {
        if (alive) setLoadingDetalhe(false)
      })
    return () => {
      alive = false
    }
  }, [municipioNome])

  function toggleFiltroPartido(partido: string) {
    setFiltroPartido((atual) => (partidosIguais(partido, atual) ? null : partido))
  }

  const partidosAno = detalhe?.partidos[anoPartido] ?? []

  const metricas = useMemo(() => {
    if (!detalhe) return null
    const topFed = detalhe.cargos.federal2026[0]
    const topEst = detalhe.cargos.estadual2026[0]
    const topPref = detalhe.cargos.prefeito2024[0]
    const topVer = detalhe.cargos.vereador2024[0]
    return {
      federal: topFed
        ? {
            nome: nomeProprio(limparNomeUrna(topFed.urna, topFed.numero) || topFed.urna),
            votos: topFed.votos,
          }
        : null,
      estadual: topEst
        ? {
            nome: nomeProprio(limparNomeUrna(topEst.urna, topEst.numero) || topEst.urna),
            votos: topEst.votos,
          }
        : null,
      prefeito: topPref
        ? {
            nome: nomeProprio(limparNomeUrna(topPref.urna, topPref.numero) || topPref.urna),
            votos: topPref.votos,
          }
        : null,
      vereador: topVer
        ? {
            nome: nomeProprio(limparNomeUrna(topVer.urna, topVer.numero) || topVer.urna),
            votos: topVer.votos,
          }
        : null,
      qtdFederal: detalhe.cargos.federal2026.length,
      qtdEstadual: detalhe.cargos.estadual2026.length,
      qtdVereador: detalhe.cargos.vereador2024.length,
      qtdVereadorEleitos: detalhe.cargos.vereador2024.filter((v) =>
        isSituacaoEleito(v.situacao),
      ).length,
      qtdPartidos: detalhe.partidos['2026'].length,
    }
  }, [detalhe])

  if (loadingLista) {
    return (
      <div className="rounded-2xl border border-graphite/10 bg-white px-6 py-16 text-center shadow-ck">
        <p className="text-sm text-ck-muted">Carregando painel por cidade…</p>
      </div>
    )
  }

  if (erroLista) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-sm text-red-700">
        {erroLista}
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ck-muted">
            Território
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-graphite sm:text-2xl">
            Painel por cidade
          </h2>
          <p className="mt-1 text-sm text-ck-muted">
            Federal, estadual, prefeito, vereador e votação por partido no município.
          </p>
        </div>
        <div className="w-full lg:max-w-sm">
          <label className="relative block min-w-0">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-ck-muted">
              Município
            </span>
            <MapPin className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 text-ck-muted" />
            <select
              value={municipioNome}
              onChange={(e) => setMunicipioNome(e.target.value)}
              className={`${selectClass} ${municipioNome ? 'border-yellow bg-white' : ''}`}
            >
              <option value="">Selecione um município…</option>
              {municipios.map((m) => (
                <option key={m.codigo || m.nome} value={m.nome}>
                  {m.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {!municipioNome ? (
        <div className="rounded-2xl border border-dashed border-graphite/15 bg-white px-6 py-16 text-center shadow-ck">
          <p className="text-sm font-medium text-graphite">Escolha um município</p>
          <p className="mt-1 text-[13px] text-ck-muted">
            Os rankings de candidatos e partidos aparecem após a seleção.
          </p>
          <p className="mt-3 text-[12px] text-ck-muted">{municipios.length} municípios disponíveis</p>
        </div>
      ) : null}

      {municipioNome && loadingDetalhe ? (
        <div className="rounded-2xl border border-graphite/8 bg-white px-6 py-16 text-center shadow-ck">
          <p className="text-sm text-ck-muted">
            Carregando votação de {nomeProprio(municipioNome)}…
          </p>
        </div>
      ) : null}

      {erroDetalhe ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-sm text-red-700">
          {erroDetalhe}
        </div>
      ) : null}

      {detalhe && metricas && !loadingDetalhe ? (
        <>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.45fr)]">
            <section className="relative overflow-hidden rounded-2xl bg-graphite p-5 text-white shadow-ck">
              <div className="relative flex items-center gap-4">
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/10 ring-2 ring-yellow/80">
                  <Building2 className="h-7 w-7 text-yellow" />
                  <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-yellow text-graphite shadow">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50">
                    Município
                  </p>
                  <h3 className="truncate text-[20px] font-bold tracking-tight">
                    {nomeProprio(detalhe.municipio)}
                  </h3>
                  <p className="mt-0.5 text-[13px] text-white/60">
                    UE {detalhe.codigo || '—'}
                    {filtroPartido ? ` · filtro ${filtroPartido}` : ''}
                  </p>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                label="Líder federal 2026"
                value={metricas.federal?.nome ?? '—'}
                icon={Vote}
                sub={
                  metricas.federal
                    ? `${formatarVotosPainel(metricas.federal.votos)} votos`
                    : undefined
                }
              />
              <MetricCard
                label="Líder estadual 2026"
                value={metricas.estadual?.nome ?? '—'}
                icon={Briefcase}
                sub={
                  metricas.estadual
                    ? `${formatarVotosPainel(metricas.estadual.votos)} votos`
                    : undefined
                }
              />
              <MetricCard
                label="Prefeito 2024"
                value={metricas.prefeito?.nome ?? '—'}
                icon={Building2}
                sub={
                  metricas.prefeito
                    ? `${formatarVotosPainel(metricas.prefeito.votos)} votos`
                    : undefined
                }
              />
              <MetricCard
                label="Vereadores eleitos"
                value={formatarVotosPainel(metricas.qtdVereadorEleitos)}
                icon={Users}
                sub={
                  metricas.qtdVereadorEleitos > 0
                    ? `${metricas.qtdVereador} candidaturas com voto`
                    : `${metricas.qtdVereador} com voto`
                }
              />
            </div>
          </div>

          <div className="flex flex-col gap-2.5 rounded-xl border border-graphite/8 bg-white px-3 py-2.5 shadow-ck xl:rounded-2xl xl:px-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-[13px] font-bold text-graphite xl:text-[14px]">
                  Resultados no município
                </h3>
                <p className="text-[11px] text-ck-muted">
                  {metricas.qtdEstadual} estaduais · {metricas.qtdFederal} federais ·{' '}
                  {metricas.qtdVereadorEleitos} vereadores eleitos
                  {filtroPartido ? ` · ${filtroPartido}` : ''}
                </p>
              </div>
              {filtroPartido ? (
                <button
                  type="button"
                  onClick={() => setFiltroPartido(null)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-yellow px-3.5 text-[12px] font-bold text-graphite shadow-[0_6px_16px_rgba(242,185,0,0.35)] transition hover:bg-yellow-hot"
                >
                  Limpar · {filtroPartido}
                </button>
              ) : null}
            </div>
            <LegendaSituacao />
          </div>

          <div className="grid items-start gap-2.5 md:grid-cols-2 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,0.8fr)] xl:gap-3">
            <QuadroCandidatos
              titulo="Dep. estadual 2026"
              itens={detalhe.cargos.estadual2026}
              mostrarSituacao
              mostrarPesoCidade
              filtroPartido={filtroPartido}
            />
            <QuadroCandidatos
              titulo="Dep. federal 2026"
              itens={detalhe.cargos.federal2026}
              mostrarSituacao
              mostrarPesoCidade
              filtroPartido={filtroPartido}
            />
            <QuadroCandidatos
              titulo="Prefeito 2024"
              itens={detalhe.cargos.prefeito2024}
              mostrarSituacao
              filtroPartido={filtroPartido}
            />
            <QuadroCandidatos
              titulo="Vereador 2024"
              itens={detalhe.cargos.vereador2024}
              mostrarSituacao
              filtroPartido={filtroPartido}
            />
            <QuadroPartidos
              itens={partidosAno}
              ano={anoPartido}
              onAno={setAnoPartido}
              filtroPartido={filtroPartido}
              onFiltrar={toggleFiltroPartido}
            />
          </div>
        </>
      ) : null}
    </div>
  )
}
