/** Composição visual do hero: análise de resultados (sem mock de hardware). */

const MUNICIPIOS = [
  { nome: 'Capital', votos: '42.8k', pct: 92 },
  { nome: 'Região metropolitana', votos: '18.6k', pct: 74 },
  { nome: 'Interior norte', votos: '11.2k', pct: 58 },
  { nome: 'Interior sul', votos: '8.4k', pct: 46 },
  { nome: 'Litoral', votos: '6.1k', pct: 34 },
]

const SPARK = [28, 34, 31, 42, 48, 45, 58, 63, 61, 72, 78, 84]

export function HeroProductMock() {
  const maxSpark = Math.max(...SPARK)

  return (
    <div className="hero-product relative mx-auto w-full max-w-[560px]">
      <div className="relative overflow-hidden rounded-[20px] border border-white/[0.08] bg-gradient-to-br from-white/[0.07] to-white/[0.02] p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ck-muted-dark">
              Análise de resultados
            </p>
            <p className="mt-1.5 text-lg font-bold tracking-tight text-white">
              Resultados · eleição 2026
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {['Brasil', 'Estado', 'Cargo', '2026'].map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-ck-muted-dark"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-full border border-yellow/30 bg-yellow/10 px-2.5 py-1 text-[11px] font-semibold text-yellow">
            +12,4% vs ciclo anterior
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {[
            { label: 'Votos', value: '184.2k' },
            { label: 'Municípios', value: '224' },
            { label: 'Seções', value: '8.1k' },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-white/[0.06] bg-graphite-deep/40 px-3 py-3"
            >
              <p className="text-[10px] font-medium uppercase tracking-wide text-ck-muted-dark">
                {kpi.label}
              </p>
              <p className="mt-1 text-xl font-extrabold tracking-tight text-white tabular-nums">
                {kpi.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-[1.15fr_0.85fr]">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[12px] font-semibold text-white/90">Ranking municipal</p>
              <p className="text-[11px] text-ck-muted-dark">Top 5</p>
            </div>
            <ul className="space-y-2.5">
              {MUNICIPIOS.map((m, i) => (
                <li key={m.nome}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-[12px]">
                    <span className="flex items-center gap-2 text-white/90">
                      <span className="w-4 tabular-nums text-ck-muted-dark">{i + 1}</span>
                      {m.nome}
                    </span>
                    <span className="tabular-nums text-ck-muted-dark">{m.votos}</span>
                  </div>
                  <div className="h-[5px] overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="hero-bar h-full rounded-full bg-yellow"
                      style={{ width: `${m.pct}%`, animationDelay: `${i * 90}ms` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col">
            <p className="text-[12px] font-semibold text-white/90">Evolução do desempenho</p>
            <p className="mt-1 text-[11px] text-ck-muted-dark">Série ilustrativa · 12 períodos</p>
            <div className="mt-4 flex flex-1 items-end gap-1.5 rounded-2xl border border-white/[0.06] bg-graphite-deep/35 px-3 py-3">
              {SPARK.map((v, i) => (
                <span
                  key={i}
                  className="hero-col flex-1 rounded-sm bg-yellow/85"
                  style={{
                    height: `${(v / maxSpark) * 100}%`,
                    animationDelay: `${180 + i * 40}ms`,
                    opacity: 0.45 + (v / maxSpark) * 0.55,
                  }}
                />
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px]">
              <span className="text-ck-muted-dark">Base</span>
              <span className="font-semibold text-yellow">Pico de penetração</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
          {['Resultados', 'Comparativos', 'Território', 'Histórico'].map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-ck-muted-dark"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
