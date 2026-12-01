import Link from 'next/link'
import type { ReactNode } from 'react'
import { CockpitMark } from '@/components/cockpit-mark'

type Props = {
  title: string
  subtitle: string
  children: ReactNode
}

const glowStyle = {
  background:
    'radial-gradient(ellipse 70% 55% at 15% 10%, rgba(255,255,255,0.05), transparent 55%), linear-gradient(165deg, #2a2d31 0%, #242629 48%, #1e2023 100%)',
}

export function AuthShell({ title, subtitle, children }: Props) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      {/* Desktop brand panel */}
      <aside className="relative hidden overflow-hidden bg-graphite lg:flex lg:flex-col">
        <div aria-hidden={true} className="pointer-events-none absolute inset-0" style={glowStyle} />
        <div className="relative z-10 flex flex-1 flex-col justify-between px-10 py-10 xl:px-14">
          <Link href="/">
            <CockpitMark tone="dark" />
          </Link>

          <div className="max-w-md">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ck-muted-dark">
              Acesso seguro
            </p>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-4xl">
              Inteligência eleitoral com padrão executivo.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ck-muted-dark">
              Resultados, comparativos e evolução para qualquer estado e cargo — com a mesma
              disciplina visual do produto.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              {['Resultados', 'Comparativos', 'Evolução', 'Por cidade'].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-ck-muted-dark"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <p className="text-[12px] text-white/35">COCKPIT · Plataforma de inteligência eleitoral</p>
        </div>
      </aside>

      {/* Mobile: one graphite canvas. Desktop right: light form column */}
      <div className="relative flex min-h-screen flex-col bg-graphite lg:bg-[#f3f4f5]">
        <div
          aria-hidden={true}
          className="pointer-events-none absolute inset-0 lg:hidden"
          style={glowStyle}
        />

        <div className="relative z-10 flex flex-1 flex-col px-5 pb-8 pt-6 sm:px-8 lg:items-center lg:justify-center lg:px-8 lg:py-10">
          <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col lg:flex-none">
            <Link href="/" className="inline-flex self-start">
              <span className="lg:hidden">
                <CockpitMark tone="dark" />
              </span>
              <span className="hidden lg:inline-flex">
                <CockpitMark tone="light" showTagline={false} />
              </span>
            </Link>

            {/* Brand copy — continuous with form on mobile */}
            <div className="mt-8 lg:hidden">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ck-muted-dark">
                Acesso seguro
              </p>
              <p className="mt-3 text-[1.35rem] font-extrabold leading-snug tracking-tight text-white">
                Inteligência eleitoral com padrão executivo.
              </p>
            </div>

            <div className="mt-7 flex flex-1 flex-col lg:mt-8 lg:flex-none">
              <div className="rounded-[22px] border border-white/[0.1] bg-white/[0.04] p-5 backdrop-blur-sm sm:p-6 lg:border-graphite/10 lg:bg-white lg:p-7 lg:backdrop-blur-none">
                <h1 className="text-[1.4rem] font-extrabold tracking-tight text-white lg:text-[1.65rem] lg:text-graphite">
                  {title}
                </h1>
                <p className="mt-2 text-[13px] leading-relaxed text-ck-muted-dark lg:text-ck-muted">
                  {subtitle}
                </p>
                <div className="auth-form-surface mt-6">{children}</div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 lg:hidden">
                {['Resultados', 'Comparativos', 'Evolução', 'Por cidade'].map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-medium text-ck-muted-dark"
                  >
                    {item}
                  </span>
                ))}
              </div>

              <p className="mt-auto pt-8 text-center text-[11px] text-white/30 lg:hidden">
                COCKPIT · Plataforma de inteligência eleitoral
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
