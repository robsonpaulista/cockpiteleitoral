import type { Metadata } from 'next'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { PlanCards } from '@/components/plan-cards'

export const metadata: Metadata = {
  title: 'Planos',
}

export default function PlanosPage() {
  return (
    <div className="min-h-screen bg-[#f3f4f5]">
      <SiteHeader variant="light" />
      <main className="mx-auto max-w-shell px-5 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ck-muted">Assinatura</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-graphite sm:text-4xl">
            Escolha o plano
          </h1>
          <p className="mt-3 text-base text-ck-muted">
            COCKPIT: todos os dados e análises. COCKPIT PRO: o mesmo, com relatórios prontos para
            baixar e imprimir.
          </p>
        </div>
        <div className="mt-10">
          <PlanCards />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
