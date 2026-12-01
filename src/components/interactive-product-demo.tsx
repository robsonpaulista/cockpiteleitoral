'use client'

import { useEffect, useId, useRef, useState } from 'react'

const AUTOPLAY_MS = 5500
const BAR_DELAY_MS = 80

type SceneId = 'resultados' | 'comparativos' | 'territorio'

type Scene = {
  id: SceneId
  tab: string
  title: string
}

const SCENES: Scene[] = [
  { id: 'resultados', tab: 'Resultados', title: 'Resultados por município' },
  { id: 'comparativos', tab: 'Comparativos', title: 'Comparativo por seção' },
  { id: 'territorio', tab: 'Território', title: 'Exploração territorial' },
]

const RANKING = [
  { nome: 'Capital', votos: '42.810', pct: 92 },
  { nome: 'Região metropolitana', votos: '18.640', pct: 74 },
  { nome: 'Interior norte', votos: '11.220', pct: 58 },
  { nome: 'Interior sul', votos: '8.410', pct: 46 },
]

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function SceneResultados({ animate }: { animate: boolean }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'Total de votos', value: '184,2 mil' },
          { label: 'Municípios', value: '224' },
          { label: 'Seções c/ voto', value: '8,1 mil' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-graphite/8 bg-[#f7f8f9] px-2.5 py-2.5 sm:px-3"
          >
            <p className="text-[9px] font-semibold uppercase tracking-wide text-ck-muted">
              {kpi.label}
            </p>
            <p className="mt-1 text-[15px] font-extrabold tabular-nums tracking-tight text-graphite sm:text-[18px]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-graphite/8 p-3 sm:p-3.5">
        <p className="text-[12px] font-bold text-graphite">Distribuição por município</p>
        <ul className="mt-3 space-y-2.5">
          {RANKING.map((m, i) => (
            <li key={m.nome}>
              <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-graphite">
                  <span className="mr-1.5 tabular-nums text-ck-muted">{i + 1}.</span>
                  {m.nome}
                </span>
                <span className="tabular-nums font-semibold text-ck-muted">{m.votos}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#eceef0]">
                <div
                  className="h-full rounded-full bg-yellow transition-[width] duration-[1200ms] ease-out"
                  style={{ width: animate ? `${m.pct}%` : '0%' }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const SECOES_DEMO = [
  { id: '0142', nome: 'Seção 0142 · Centro', a: 312, b: 198 },
  { id: '0201', nome: 'Seção 0201 · Norte', a: 245, b: 280 },
  { id: '0338', nome: 'Seção 0338 · Sul', a: 401, b: 356 },
]

const TERRITORIO_NIVEIS = [
  {
    label: 'Estado',
    items: ['Capital', 'Região metropolitana', 'Interior'],
  },
  {
    label: 'Município',
    items: ['Zona Norte', 'Zona Sul', 'Centro'],
  },
  {
    label: 'Bairro',
    items: ['Seção 0142', 'Seção 0143', 'Seção 0148'],
  },
  {
    label: 'Seção',
    items: ['Local 01', 'Local 02', 'Local 03'],
  },
] as const

const ANOS_DEMO = [
  { ano: '2022', votos: 4820 },
  { ano: '2024', votos: 5340 },
  { ano: '2026', votos: 6120 },
] as const

function DemoFace({
  initials,
  tone,
}: {
  initials: string
  tone: 'graphite' | 'yellow'
}) {
  return (
    <span
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
        tone === 'yellow' ? 'bg-yellow text-graphite' : 'bg-graphite text-white'
      }`}
    >
      {initials}
    </span>
  )
}

function SceneComparativos({
  animate,
  onInteract,
}: {
  animate: boolean
  onInteract: () => void
}) {
  const [secaoIdx, setSecaoIdx] = useState(0)
  const secao = SECOES_DEMO[secaoIdx]
  const total = secao.a + secao.b
  const pctA = Math.round((secao.a / total) * 100)
  const pctB = 100 - pctA
  const diff = secao.a - secao.b
  const aFrente = diff >= 0

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-graphite/8 bg-[#f7f8f9] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <DemoFace initials="CA" tone="graphite" />
            <div className="min-w-0">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-ck-muted">
                Candidato A
              </p>
              <p className="text-[18px] font-extrabold tabular-nums text-graphite">
                {secao.a.toLocaleString('pt-BR')}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-graphite/8 bg-[#f7f8f9] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <DemoFace initials="CB" tone="yellow" />
            <div className="min-w-0">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-ck-muted">
                Candidato B
              </p>
              <p className="text-[18px] font-extrabold tabular-nums text-graphite">
                {secao.b.toLocaleString('pt-BR')}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-graphite/8 p-3 sm:p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[12px] font-bold text-graphite">Vantagem na seção</p>
            <p className="mt-0.5 text-[12px] font-semibold text-graphite">
              {aFrente ? 'Candidato A' : 'Candidato B'} à frente ·{' '}
              <span className="tabular-nums">
                {aFrente ? '+' : '−'}
                {Math.abs(diff).toLocaleString('pt-BR')} votos
              </span>
            </p>
          </div>
        </div>

        <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-yellow">
          <span
            className="h-full bg-graphite transition-[width] duration-700 ease-out"
            style={{ width: animate ? `${pctA}%` : '0%' }}
          />
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] text-ck-muted">
          <span>A · {pctA}%</span>
          <span>B · {pctB}%</span>
        </div>

        <p className="mt-3 text-[10px] font-bold uppercase tracking-wide text-ck-muted">
          Toque uma seção
        </p>
        <ul className="mt-1.5 space-y-1">
          {SECOES_DEMO.map((s, i) => {
            const selected = i === secaoIdx
            const d = s.a - s.b
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSecaoIdx(i)
                    onInteract()
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition ${
                    selected
                      ? 'bg-graphite text-white'
                      : 'bg-[#f0f1f3] text-graphite hover:bg-[#e8eaec]'
                  }`}
                >
                  <span className="text-[11px] font-semibold">{s.nome}</span>
                  <span
                    className={`text-[11px] font-bold tabular-nums ${
                      selected ? 'text-yellow' : d >= 0 ? 'text-graphite' : 'text-ck-muted'
                    }`}
                  >
                    {d >= 0 ? 'A' : 'B'} {d >= 0 ? '+' : '−'}
                    {Math.abs(d)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

function SceneTerritorio({
  animate,
  onInteract,
}: {
  animate: boolean
  onInteract: () => void
}) {
  const [nivel, setNivel] = useState(0)
  const [itemIdx, setItemIdx] = useState(0)
  const [anoIdx, setAnoIdx] = useState(2)
  const atual = TERRITORIO_NIVEIS[nivel]
  const ano = ANOS_DEMO[anoIdx]
  const maxVotos = ANOS_DEMO[ANOS_DEMO.length - 1].votos

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-graphite/8 p-3 sm:p-3.5">
        <p className="text-[12px] font-bold text-graphite">Drill territorial</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-1">
          {TERRITORIO_NIVEIS.map((n, i) => {
            const reached = i <= nivel
            return (
              <button
                key={n.label}
                type="button"
                onClick={() => {
                  setNivel(i)
                  setItemIdx(0)
                  onInteract()
                }}
                className={`rounded-lg px-2 py-1.5 text-[10px] font-bold transition ${
                  i === nivel
                    ? 'bg-yellow text-graphite'
                    : reached
                      ? 'bg-graphite text-white'
                      : 'bg-[#f0f1f3] text-ck-muted'
                }`}
              >
                {n.label}
                {i < TERRITORIO_NIVEIS.length - 1 ? (
                  <span className="ml-1 opacity-50">→</span>
                ) : null}
              </button>
            )
          })}
        </div>

        <ul className="mt-3 space-y-1">
          {atual.items.map((item, i) => {
            const selected = i === itemIdx
            return (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => {
                    setItemIdx(i)
                    if (nivel < TERRITORIO_NIVEIS.length - 1) {
                      setNivel((n) => Math.min(n + 1, TERRITORIO_NIVEIS.length - 1))
                      setItemIdx(0)
                    }
                    onInteract()
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition ${
                    selected
                      ? 'bg-graphite text-white'
                      : 'bg-[#f0f1f3] text-graphite hover:bg-[#e8eaec]'
                  }`}
                  style={{
                    opacity: animate ? 1 : 0,
                    transform: animate ? 'translateX(0)' : 'translateX(-8px)',
                    transition: `opacity 400ms ease ${i * 70}ms, transform 400ms ease ${i * 70}ms, background-color 150ms`,
                  }}
                >
                  <span className="text-[11px] font-semibold">{item}</span>
                  <span className={`text-[10px] font-bold ${selected ? 'text-yellow' : 'text-ck-muted'}`}>
                    {nivel < TERRITORIO_NIVEIS.length - 1 ? 'Abrir →' : 'Detalhe'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="rounded-xl border border-graphite/8 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] font-bold text-graphite">Evolução no recorte</p>
          <div className="flex gap-1">
            {ANOS_DEMO.map((a, i) => (
              <button
                key={a.ano}
                type="button"
                onClick={() => {
                  setAnoIdx(i)
                  onInteract()
                }}
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                  i === anoIdx ? 'bg-yellow text-graphite' : 'bg-[#f0f1f3] text-ck-muted'
                }`}
              >
                {a.ano}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-end gap-2">
          {ANOS_DEMO.map((a, i) => {
            const h = Math.round((a.votos / maxVotos) * 100)
            const selected = i === anoIdx
            return (
              <button
                key={a.ano}
                type="button"
                onClick={() => {
                  setAnoIdx(i)
                  onInteract()
                }}
                className="flex flex-1 flex-col items-center gap-1"
              >
                <div className="flex h-12 w-full items-end justify-center">
                  <span
                    className={`w-[70%] rounded-t-md transition-[height,background-color] duration-700 ease-out ${
                      selected ? 'bg-yellow' : 'bg-graphite/25'
                    }`}
                    style={{ height: animate ? `${h}%` : '0%' }}
                  />
                </div>
                <span className="text-[9px] font-bold text-ck-muted">{a.ano}</span>
              </button>
            )
          })}
          <div className="min-w-[72px] rounded-lg bg-[#f7f8f9] px-2 py-2 text-right">
            <p className="text-[8px] font-semibold uppercase text-ck-muted">{ano.ano}</p>
            <p className="text-[14px] font-extrabold tabular-nums text-graphite">
              {ano.votos.toLocaleString('pt-BR')}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export function InteractiveProductDemo() {
  const baseId = useId()
  const [index, setIndex] = useState(0)
  const [barsOn, setBarsOn] = useState(false)
  const [panelKey, setPanelKey] = useState(0)
  const manualPauseUntil = useRef(0)
  const scene = SCENES[index]

  function pauseAutoplay() {
    manualPauseUntil.current = Date.now() + AUTOPLAY_MS * 2.5
  }

  function goTo(i: number, manual = false) {
    setIndex(i)
    setBarsOn(false)
    setPanelKey((k) => k + 1)
    if (manual) pauseAutoplay()
  }

  useEffect(() => {
    const t = window.setTimeout(() => setBarsOn(true), BAR_DELAY_MS)
    return () => window.clearTimeout(t)
  }, [panelKey])

  useEffect(() => {
    if (prefersReducedMotion()) return
    const timer = window.setInterval(() => {
      if (document.hidden) return
      if (Date.now() < manualPauseUntil.current) return
      setIndex((prev) => {
        const next = (prev + 1) % SCENES.length
        setBarsOn(false)
        setPanelKey((k) => k + 1)
        return next
      })
    }, AUTOPLAY_MS)
    return () => window.clearInterval(timer)
  }, [])

  const scenes = [
    { id: 'resultados' as const, node: <SceneResultados animate={barsOn} /> },
    {
      id: 'comparativos' as const,
      node: <SceneComparativos animate={barsOn} onInteract={pauseAutoplay} />,
    },
    {
      id: 'territorio' as const,
      node: <SceneTerritorio animate={barsOn} onInteract={pauseAutoplay} />,
    },
  ]

  return (
    <div id="experiencia" className="hero-product relative mx-auto w-full max-w-[640px]">
      <div className="rounded-[22px] bg-gradient-to-br from-white/25 via-white/10 to-white/5 p-[1px] shadow-[0_28px_80px_-24px_rgba(0,0,0,0.55)] lg:origin-center lg:[transform:perspective(1000px)_rotateY(-4deg)_rotateX(2deg)] lg:transition-transform lg:duration-500 lg:hover:[transform:none]">
        <div className="overflow-hidden rounded-[21px] bg-[#e8eaec] p-2 sm:p-2.5">
          <div className="overflow-hidden rounded-[14px] bg-white text-graphite">
            <div className="flex items-center justify-between gap-2 border-b border-graphite/8 bg-[#f9fafb] px-3.5 py-2.5">
              <div className="flex items-center gap-1.5" aria-hidden>
                <span className="h-1.5 w-1.5 rounded-full bg-yellow" />
                <span className="h-1.5 w-1.5 rounded-full bg-graphite/20" />
                <span className="h-1.5 w-1.5 rounded-full bg-graphite/20" />
              </div>
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-ck-muted">
                COCKPIT · ambiente demonstrativo
              </p>
            </div>

            <div className="p-3.5 sm:p-4">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ck-muted">
                  Explore o COCKPIT
                </p>
                <h3
                  id={`${baseId}-title`}
                  className="mt-1 min-h-[1.35em] text-[17px] font-extrabold tracking-tight text-graphite sm:text-[19px]"
                >
                  {scene.title}
                </h3>
              </div>

              <div
                role="tablist"
                aria-label="Demonstração do produto"
                className="mt-3.5 flex rounded-xl bg-[#f0f1f3] p-1"
              >
                {SCENES.map((s, i) => {
                  const selected = i === index
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      id={`${baseId}-tab-${s.id}`}
                      aria-selected={selected}
                      aria-controls={`${baseId}-panel`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => goTo(i, true)}
                      className={`min-h-11 flex-1 rounded-lg px-1.5 py-2 text-[11px] font-bold transition sm:text-[12px] ${
                        selected
                          ? 'bg-graphite text-white shadow-sm'
                          : 'text-ck-muted hover:text-graphite'
                      }`}
                    >
                      {s.tab}
                    </button>
                  )
                })}
              </div>

              <div className="mt-3.5 grid">
                {scenes.map(({ id, node }) => {
                  const active = scene.id === id
                  return (
                    <div
                      key={id}
                      role={active ? 'tabpanel' : undefined}
                      id={active ? `${baseId}-panel` : undefined}
                      aria-labelledby={active ? `${baseId}-tab-${id}` : undefined}
                      aria-hidden={active ? undefined : true}
                      className={`col-start-1 row-start-1 ${
                        active
                          ? 'animate-[ck-demo-panel_450ms_ease_both]'
                          : 'invisible pointer-events-none'
                      }`}
                    >
                      {active ? <div key={panelKey}>{node}</div> : node}
                    </div>
                  )
                })}
              </div>

              <p className="mt-3.5 text-[10px] leading-relaxed text-ck-muted">
                Valores ilustrativos para demonstração da interface, não são resultados oficiais.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
