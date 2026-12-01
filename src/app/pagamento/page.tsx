import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthShell } from '@/components/auth-shell'
import { formatBRL, getPlan } from '@/lib/plans'

export const metadata: Metadata = {
  title: 'Pagamento',
}

type Props = {
  searchParams: { plano?: string; ciclo?: string }
}

export default function PagamentoPage({ searchParams }: Props) {
  const plan = getPlan(searchParams.plano)
  const ciclo = searchParams.ciclo === 'anual' ? 'anual' : 'mensal'
  const valor = plan ? (ciclo === 'anual' ? plan.precoAnual : plan.precoMensal) : null

  return (
    <AuthShell
      title="Pagamento"
      subtitle="Checkout Asaas em breve. O COCKPIT não recebe dados sensíveis de cartão."
    >
      <div className="space-y-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-ck-muted">Resumo</p>
          <p className="mt-2 text-lg font-bold text-graphite">
            {plan ? plan.nome : 'Plano a definir'} · {ciclo}
          </p>
          {valor != null ? (
            <p className="mt-1 text-sm text-ck-muted">
              {formatBRL(valor)}
              {ciclo === 'mensal' ? ' / mês' : ' / ano'}
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-dashed border-graphite/15 bg-[#f8f8f9] px-4 py-4 text-[13px] leading-relaxed text-ck-muted">
          Integração Asaas ainda não está ativa. Enquanto isso, você já pode entrar no painel com a
          conta autenticada.
        </div>

        <div className="flex flex-col gap-2.5">
          <Link
            href="/app/resultados"
            className="inline-flex h-11 items-center justify-center rounded-full bg-yellow text-sm font-bold text-graphite transition hover:bg-yellow-hot"
          >
            Ir ao painel
          </Link>
          <Link
            href="/planos"
            className="inline-flex h-11 items-center justify-center rounded-full border border-graphite/15 bg-white text-sm font-semibold text-graphite transition hover:bg-[#f8f8f9]"
          >
            Voltar aos planos
          </Link>
        </div>
      </div>
    </AuthShell>
  )
}
