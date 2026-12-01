import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Minha assinatura',
}

export default function AssinaturaPage() {
  return (
    <div className="max-w-xl border-b border-graphite/10 pb-10 pt-2">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ck-muted">Conta</p>
      <h1 className="mt-2 text-[1.5rem] font-bold tracking-tight text-graphite">Assinatura</h1>
      <p className="mt-3 text-[14px] leading-relaxed text-ck-muted">
        Plano, ciclo, status, renovação e cobranças entram após a integração Asaas.
      </p>
      <div className="mt-5 rounded-xl border border-graphite/10 bg-white px-4 py-3 text-[13px] text-ck-muted">
        Autenticação já ativa via Supabase. Cobrança e entitlements ainda não.
      </div>
    </div>
  )
}
