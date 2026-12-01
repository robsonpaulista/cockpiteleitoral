import Link from 'next/link'
import { ArrowRight, MonitorSmartphone } from 'lucide-react'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { PlanCards } from '@/components/plan-cards'
import { InteractiveProductDemo } from '@/components/interactive-product-demo'
import { InteractiveFeatureCards } from '@/components/interactive-feature-cards'

const TERRITORY_STEPS = ['Estado', 'Município', 'Bairro', 'Seção eleitoral']

const FAQ = [
  {
    q: 'De onde vêm os dados?',
    a: 'Dados eleitorais públicos do TSE, consolidados para consulta e análise na plataforma.',
  },
  {
    q: 'A assinatura é por usuário?',
    a: 'Sim. Uma assinatura habilita um usuário, que pode acessar em diferentes dispositivos.',
  },
  {
    q: 'Posso cancelar quando quiser?',
    a: 'O cancelamento impede a renovação e mantém o acesso até o fim do período já pago. Detalhes finais serão publicados com a cobrança Asaas.',
  },
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="hero-stage relative overflow-hidden">
        <div aria-hidden={true} className="hero-glow pointer-events-none absolute inset-0" />
        <div
          aria-hidden={true}
          className="pointer-events-none absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.9) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(ellipse 70% 60% at 80% 40%, black, transparent)',
          }}
        />

        <SiteHeader variant="dark" />

        <section className="relative z-10">
          <div className="mx-auto grid max-w-shell items-center gap-10 px-5 pb-14 pt-8 sm:px-8 lg:grid-cols-[0.92fr_1.08fr] lg:gap-8 lg:pb-20 lg:pt-10">
            <div className="hero-copy max-w-[520px]">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-yellow">
                Plataforma de dados eleitorais
              </p>
              <h1 className="mt-5 text-[2.55rem] font-extrabold leading-[1.05] tracking-[-0.035em] text-white sm:text-[3.25rem] lg:text-[3.75rem]">
                Dados que você pode <span className="text-yellow">explorar.</span>
              </h1>
              <p className="mt-5 max-w-[420px] text-[15px] leading-[1.7] text-ck-muted-dark sm:text-base">
                Resultados, comparativos e território em uma plataforma visual. Descubra as
                informações por trás de cada recorte.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <a
                  href="#experiencia"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-yellow px-6 text-sm font-bold text-graphite transition hover:bg-yellow-hot"
                >
                  Explorar demonstração
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </a>
                <Link
                  href="/planos"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/30 px-5 text-sm font-semibold text-white transition hover:bg-white/[0.06]"
                >
                  Conhecer planos
                </Link>
              </div>
              <p className="mt-5 text-[12px] text-white/40">
                Uma experiência interativa — sem cadastro nesta demonstração.
              </p>
            </div>

            <div className="lg:justify-self-end">
              <InteractiveProductDemo />
            </div>
          </div>
        </section>
      </div>

      <main>
        <section id="funcionalidades" className="border-b border-ck-border bg-[#f3f4f5]">
          <div className="mx-auto max-w-shell px-5 py-16 sm:px-8 sm:py-20">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ck-muted">
                Uma plataforma, várias leituras
              </p>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-graphite sm:text-[1.85rem]">
                Da visão geral ao detalhe, sem perder o contexto.
              </h2>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ck-muted">
                Explore diferentes recortes em uma interface desenhada para desktop e celular.
              </p>
            </div>

            <InteractiveFeatureCards />
          </div>
        </section>

        <section className="border-b border-white/5 bg-graphite">
          <div className="mx-auto max-w-shell px-5 py-16 sm:px-8 sm:py-20">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-yellow">
                Experiência responsiva
              </p>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-[1.85rem]">
                O mesmo produto. A melhor leitura em cada tela.
              </h2>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ck-muted-dark">
                Interface adaptativa, informação hierarquizada e navegação pensada para cada
                dispositivo.
              </p>
            </div>

            <div className="mt-10 grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
              <div className="rounded-[22px] border border-white/10 bg-white/[0.04] p-5 sm:p-6">
                <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-white/45">
                  <MonitorSmartphone className="h-3.5 w-3.5 text-yellow" />
                  Exemplo de navegação
                </div>
                <ul className="space-y-2">
                  {TERRITORY_STEPS.map((step, i) => (
                    <li
                      key={step}
                      className="flex items-center justify-between rounded-xl bg-white/[0.06] px-4 py-3.5"
                    >
                      <span className="text-[14px] font-medium text-white/85">{step}</span>
                      <span className="text-[13px] font-bold text-yellow">
                        {i < TERRITORY_STEPS.length - 1 ? '→' : '↗'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-[1.55rem] font-extrabold tracking-tight text-white sm:text-[1.75rem]">
                  Explore no seu ritmo.
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-ck-muted-dark">
                  Mostre primeiro o essencial e abra detalhes quando precisar, sem sobrecarregar a
                  tela com dezenas de indicadores.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {['Mobile-first', 'Filtros', 'Visualização', 'Dados públicos'].map((chip) => (
                    <span
                      key={chip}
                      className="rounded-full border border-white/15 px-3 py-1.5 text-[12px] font-medium text-white/65"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="sobre" className="border-b border-ck-border bg-ck-bg py-16 sm:py-20">
          <div className="mx-auto max-w-shell px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ck-muted">Sobre</p>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-graphite sm:text-3xl">
                Inteligência eleitoral para quem decide com dados
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-ck-muted">
                O COCKPIT ELEITORAL é o produto comercial de consulta e análise de dados eleitorais
                públicos, com leitura clara por cargo, território e evolução.
              </p>
            </div>
          </div>
        </section>

        <section id="planos" className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-shell px-5 sm:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ck-muted">
                Assinatura
              </p>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-graphite sm:text-3xl">
                Todos os dados. Todas as análises.
              </h2>
              <p className="mt-3 text-[15px] text-ck-muted">
                No PRO, relatórios prontos para baixar e imprimir. Assinatura individual (1
                usuário), ciclo mensal ou anual.
              </p>
            </div>
            <div className="mt-10">
              <PlanCards />
            </div>
          </div>
        </section>

        <section className="border-t border-ck-border bg-ck-bg py-16 sm:py-20">
          <div className="mx-auto max-w-shell px-5 sm:px-8">
            <h2 className="text-2xl font-extrabold tracking-tight text-graphite sm:text-3xl">
              Perguntas frequentes
            </h2>
            <div className="mt-8 divide-y divide-ck-border rounded-ck border border-ck-border bg-white">
              {FAQ.map((item) => (
                <details key={item.q} className="group px-5 py-4">
                  <summary className="cursor-pointer list-none text-sm font-semibold text-graphite marker:content-none">
                    <span className="flex items-center justify-between gap-4">
                      {item.q}
                      <span className="text-ck-muted transition group-open:rotate-45">+</span>
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-ck-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
