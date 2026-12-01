'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Check } from 'lucide-react'
import { PLANS, formatBRL, type PlanId } from '@/lib/plans'

type Props = {
  cicloInicial?: 'mensal' | 'anual'
  destaqueId?: PlanId
}

export function PlanCards({ cicloInicial = 'mensal', destaqueId }: Props) {
  const [ciclo, setCiclo] = useState<'mensal' | 'anual'>(cicloInicial)

  return (
    <div>
      <div className="mb-8 flex justify-center">
        <div className="inline-flex rounded-full border border-ck-border bg-white p-1">
          {(['mensal', 'anual'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCiclo(c)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize transition ${
                ciclo === c ? 'bg-graphite text-white' : 'text-ck-muted hover:text-graphite'
              }`}
            >
              {c}
              {c === 'anual' ? (
                <span className="ml-1.5 text-[11px] font-semibold text-yellow">−17%</span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-3xl gap-5 md:grid-cols-2">
        {PLANS.map((plan) => {
          const destaque = plan.recomendado || plan.id === destaqueId
          const preco = ciclo === 'mensal' ? plan.precoMensal : Math.round((plan.precoAnual / 12) * 100) / 100
          return (
            <article
              key={plan.id}
              className={`relative flex flex-col rounded-[22px] border bg-white p-6 shadow-ck sm:p-7 ${
                destaque ? 'border-yellow ring-1 ring-yellow' : 'border-ck-border'
              }`}
            >
              {destaque ? (
                <span className="absolute -top-3 left-6 rounded-full bg-yellow px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-graphite">
                  Recomendado
                </span>
              ) : null}
              <h3 className="text-lg font-extrabold tracking-tight text-graphite">{plan.nome}</h3>
              <p className="mt-1.5 text-[13px] font-medium leading-snug text-graphite/80">
                {plan.tagline}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ck-muted">{plan.descricao}</p>
              <p className="mt-5 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold tracking-tight text-graphite sm:text-[2.15rem]">
                  {formatBRL(preco)}
                </span>
                <span className="text-sm text-ck-muted">/mês</span>
              </p>
              {ciclo === 'anual' ? (
                <p className="mt-1 text-xs text-ck-muted">
                  Cobrado anualmente · {formatBRL(plan.precoAnual)}
                </p>
              ) : (
                <p className="mt-1 text-xs text-ck-muted">Cobrança mensal</p>
              )}
              <ul className="mt-5 flex-1 space-y-2.5">
                {plan.destaques.map((item) => (
                  <li key={item} className="flex gap-2 text-sm text-graphite">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-yellow" strokeWidth={2.5} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={`/cadastro?plano=${plan.id}&ciclo=${ciclo}`}
                className={`mt-6 inline-flex h-11 items-center justify-center rounded-full text-sm font-semibold transition ${
                  destaque
                    ? 'bg-yellow text-graphite hover:brightness-95'
                    : 'bg-graphite text-white hover:bg-graphite/90'
                }`}
              >
                Começar com {plan.nome}
              </Link>
            </article>
          )
        })}
      </div>
    </div>
  )
}
