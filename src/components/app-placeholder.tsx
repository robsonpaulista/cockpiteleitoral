import Link from 'next/link'

type Props = {
  eyebrow: string
  title: string
  description: string
}

export function AppPlaceholder({ eyebrow, title, description }: Props) {
  return (
    <div className="max-w-xl border-b border-graphite/10 pb-10 pt-2">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ck-muted">{eyebrow}</p>
      <h1 className="mt-2 text-[1.5rem] font-bold tracking-tight text-graphite">{title}</h1>
      <p className="mt-3 text-[14px] leading-relaxed text-ck-muted">{description}</p>
      <Link
        href="/app/resultados"
        className="mt-6 inline-flex h-9 items-center rounded-lg bg-yellow px-3.5 text-[13px] font-bold text-graphite transition hover:bg-yellow-hot"
      >
        Ir para Resultados
      </Link>
    </div>
  )
}
