'use client'

import { useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  History,
  Search,
  X,
} from 'lucide-react'
import { CandidatoAvatar } from '@/components/candidato-avatar'
import { Button, Card } from '@/components/ui'
import { nomeProprio } from '@/lib/comparativo-ui'
import {
  candidatoTemHistorico,
  formatarPctCidade,
  formatarVotosPainel,
  pctCidadeNoTotal,
  type PainelCidadeCandidato,
} from '@/lib/painel-cidade'
import { formatarSituacaoEleitoral } from '@/lib/resultados-format'
import { normalizeSearchText } from '@/lib/services/busca-global-service'

const INITIAL_PREVIEW = 5
const PAGE_SIZE = 30

type SituacaoFiltro = 'todos' | 'eleito' | 'suplente' | 'nao-eleito'

const SITUACAO_FILTROS: ReadonlyArray<{ value: SituacaoFiltro; label: string }> = [
  { value: 'todos', label: 'Todos' },
  { value: 'eleito', label: 'Eleitos' },
  { value: 'suplente', label: 'Suplentes' },
  { value: 'nao-eleito', label: 'Não eleitos' },
]

function badgeSituacaoClasses(tom: 'eleito' | 'suplente' | 'nao-eleito'): string {
  if (tom === 'eleito') {
    return 'bg-semantic-success/12 text-semantic-success border-semantic-success/25'
  }
  if (tom === 'suplente') {
    return 'bg-gold-soft text-gold-text border-gold/30'
  }
  return 'bg-cloud text-cx-slate border-mist'
}

interface CidadeCandidatosSectionProps {
  id: string
  titulo: string
  ano: '2024' | '2026'
  subtituloHeader: string
  icon: React.ReactNode
  candidatos: PainelCidadeCandidato[]
  modoPercentual: 'total-candidato' | 'cargo-municipio'
  onSelecionarCandidato: (c: PainelCidadeCandidato) => void
}

export function CidadeCandidatosSection({
  id,
  titulo,
  ano,
  subtituloHeader,
  icon,
  candidatos,
  modoPercentual,
  onSelecionarCandidato,
}: CidadeCandidatosSectionProps) {
  const [expandido, setExpandido] = useState<boolean>(false)
  const [busca, setBusca] = useState<string>('')
  const [filtroSituacao, setFiltroSituacao] = useState<SituacaoFiltro>('todos')
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE)

  // Ranking municipal original por votação (preservado mesmo com busca/filtro)
  const ranqueados = useMemo(() => {
    const sorted = [...candidatos].sort(
      (a, b) =>
        b.votos - a.votos ||
        a.urna.localeCompare(b.urna, 'pt-BR', { sensitivity: 'base' }),
    )
    let lastVotos: number | null = null
    let lastRank = 0
    let countPos = 0
    return sorted.map((c) => {
      let posicao: number | null = null
      if (c.votos > 0) {
        countPos += 1
        if (lastVotos !== null && c.votos === lastVotos) {
          posicao = lastRank
        } else {
          posicao = countPos
          lastRank = countPos
          lastVotos = c.votos
        }
      }
      const situacao = formatarSituacaoEleitoral(c.situacao, c.urna || c.nome)
      return { candidato: c, posicao, situacao }
    })
  }, [candidatos])

  const totalVotosCargoMunicipio = useMemo(
    () => candidatos.reduce((acc, c) => acc + c.votos, 0),
    [candidatos],
  )

  const filtrados = useMemo(() => {
    if (!expandido) return ranqueados.slice(0, INITIAL_PREVIEW)
    const q = normalizeSearchText(busca)
    return ranqueados.filter(({ candidato, situacao }) => {
      if (filtroSituacao !== 'todos' && situacao?.tom !== filtroSituacao) {
        return false
      }
      if (q) {
        const text = normalizeSearchText(
          `${candidato.urna} ${candidato.nome} ${candidato.numero} ${candidato.partido}`,
        )
        if (!text.includes(q)) return false
      }
      return true
    })
  }, [busca, expandido, filtroSituacao, ranqueados])

  const visiveis = expandido ? filtrados.slice(0, visibleCount) : filtrados
  const temMais = expandido && visiveis.length < filtrados.length

  function handleToggleExpand() {
    setExpandido((prev) => {
      if (prev) {
        setBusca('')
        setFiltroSituacao('todos')
        setVisibleCount(PAGE_SIZE)
      }
      return !prev
    })
  }

  return (
    <section id={id} className="scroll-mt-28">
      <Card padding="none" className="overflow-hidden">
        {/* Cabeçalho da seção */}
        <div className="flex items-start justify-between gap-3 border-b border-mist/75 px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-gold-soft text-gold-text">
              {icon}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <h2 className="font-display text-[16.5px] font-bold tracking-[-0.015em] text-carbon">
                  {titulo}
                </h2>
                <span className="font-ui text-[12px] font-medium text-cx-slate cx-tabular">
                  {ano}
                </span>
              </div>
              <p className="mt-0.5 font-ui text-[12.5px] text-cx-slate cx-tabular">
                {subtituloHeader}
              </p>
            </div>
          </div>
        </div>

        {/* Controles de busca e filtro (somente quando expandido) */}
        {expandido && candidatos.length > INITIAL_PREVIEW ? (
          <div className="space-y-2.5 border-b border-mist/75 bg-cloud/35 px-4 py-3 sm:px-5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-slate"
                aria-hidden="true"
              />
              <input
                type="search"
                value={busca}
                onChange={(e) => {
                  setBusca(e.target.value)
                  setVisibleCount(PAGE_SIZE)
                }}
                placeholder="Buscar por nome, número ou partido..."
                aria-label={`Buscar em ${titulo}`}
                className="min-h-[42px] w-full rounded-cx-input border border-mist bg-pure py-2 pl-10 pr-9 font-ui text-[14px] text-carbon placeholder:text-cx-slate outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
              />
              {busca ? (
                <button
                  type="button"
                  onClick={() => {
                    setBusca('')
                    setVisibleCount(PAGE_SIZE)
                  }}
                  aria-label="Limpar busca"
                  className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-cx-slate hover:bg-cloud hover:text-carbon"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div
              role="group"
              aria-label={`Filtrar ${titulo} por situação`}
              className="grid grid-cols-4 rounded-[10px] border border-mist bg-pure p-1 sm:inline-grid sm:w-auto"
            >
              {SITUACAO_FILTROS.map((f) => {
                const active = filtroSituacao === f.value
                return (
                  <button
                    key={f.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setFiltroSituacao(f.value)
                      setVisibleCount(PAGE_SIZE)
                    }}
                    className={[
                      'min-h-[34px] rounded-[8px] px-2 font-ui text-[12px] transition-colors sm:px-3',
                      active
                        ? 'bg-carbon font-semibold text-pure'
                        : 'font-medium text-cx-slate hover:text-carbon',
                    ].join(' ')}
                  >
                    {f.label}
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}

        {/* Listagem */}
        {candidatos.length === 0 ? (
          <div className="px-4 py-8 text-center font-ui text-[13.5px] text-cx-slate">
            Dados indisponíveis para esta categoria neste município.
          </div>
        ) : visiveis.length === 0 ? (
          <div className="px-4 py-8 text-center font-ui text-[13.5px] text-cx-slate">
            Nenhum candidato encontrado para o filtro aplicado.
          </div>
        ) : (
          <ul className="divide-y divide-mist/70">
            {visiveis.map(({ candidato: c, posicao, situacao }) => {
              const temHist = candidatoTemHistorico(c)
              const pct =
                modoPercentual === 'total-candidato'
                  ? pctCidadeNoTotal(c.votos, c.votosTotal)
                  : totalVotosCargoMunicipio > 0
                    ? (c.votos / totalVotosCargoMunicipio) * 100
                    : null

              return (
                <li key={`${c.ano}-${c.cargo}-${c.numero}-${c.sq}`}>
                  <button
                    type="button"
                    onClick={() => onSelecionarCandidato(c)}
                    className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-cx-press hover:bg-cloud/55 active:bg-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="w-6 shrink-0 text-right font-display text-[12.5px] font-semibold text-cx-slate cx-tabular">
                        {posicao != null ? `${posicao}º` : '—'}
                      </span>

                      <div className="relative shrink-0">
                        <CandidatoAvatar
                          nome={c.urna || c.nome}
                          sq={c.sq}
                          ano={c.ano}
                          size="sm"
                          className="h-10 w-10"
                        />
                        {temHist ? (
                          <span
                            title="Possui histórico em outras eleições"
                            className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-pure bg-gold text-carbon"
                          >
                            <History className="h-2.5 w-2.5" aria-hidden="true" />
                          </span>
                        ) : null}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-display text-[14.5px] font-semibold leading-snug text-carbon">
                          {nomeProprio(c.urna || c.nome)}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-ui text-[12px] text-cx-slate cx-tabular">
                          <span>
                            {[c.partido, `Nº ${c.numero}`].filter(Boolean).join(' · ')}
                          </span>
                          {situacao ? (
                            <span
                              className={[
                                'inline-flex rounded-full border px-1.5 py-[1px] text-[10.5px] font-semibold leading-tight',
                                badgeSituacaoClasses(situacao.tom),
                              ].join(' ')}
                            >
                              {situacao.rotulo}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <div className="text-right cx-tabular">
                        <p className="font-display text-[15px] font-bold leading-tight text-carbon">
                          {formatarVotosPainel(c.votos)}
                        </p>
                        <p
                          className="font-ui text-[11.5px] text-cx-slate"
                          title={
                            modoPercentual === 'total-candidato'
                              ? 'Participação deste município no total estadual do candidato'
                              : 'Participação nos votos válidos nominais do cargo no município'
                          }
                        >
                          {pct !== null ? formatarPctCidade(pct) : '—'}
                        </p>
                      </div>
                      <ChevronRight
                        className="h-4 w-4 text-cx-slate/65 transition-transform duration-cx-micro group-hover:translate-x-0.5 group-hover:text-carbon"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        {/* Base explicativa discreta + Expansão progressiva */}
        {candidatos.length > 0 ? (
          <div className="border-t border-mist/75 bg-pure px-4 py-3 sm:px-5">
            <p className="mb-2 font-ui text-[11.5px] text-cx-slate">
              {modoPercentual === 'total-candidato'
                ? 'Percentual referente à participação deste município no total de votos do candidato.'
                : 'Percentual referente aos votos nominais do cargo no município.'}
            </p>

            {candidatos.length > INITIAL_PREVIEW ? (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                {temMais ? (
                  <Button
                    variant="secondary"
                    onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                    rightIcon={<ChevronDown className="h-4 w-4" aria-hidden="true" />}
                    className="w-full sm:w-auto"
                  >
                    Carregar mais ({formatarVotosPainel(filtrados.length - visiveis.length)} restantes)
                  </Button>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={handleToggleExpand}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-cx-button bg-gold-soft px-4 font-ui text-[13px] font-semibold text-gold-text transition-colors hover:bg-gold/25 sm:w-auto"
                >
                  {expandido ? (
                    <>
                      Recolher
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      Ver todos os {formatarVotosPainel(candidatos.length)} candidatos
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Card>
    </section>
  )
}
