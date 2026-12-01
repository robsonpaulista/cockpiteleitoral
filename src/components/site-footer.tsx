import Link from 'next/link'
import { CockpitMark } from '@/components/cockpit-mark'

export function SiteFooter() {
  return (
    <footer className="border-t border-ck-border bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <CockpitMark tone="light" showTagline={false} />
          <p className="mt-2 text-sm text-ck-muted">
            Inteligência eleitoral com dados públicos do TSE.
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-ck-muted">
          <Link href="/planos" className="hover:text-graphite">
            Planos
          </Link>
          <Link href="/login" className="hover:text-graphite">
            Entrar
          </Link>
          <span className="cursor-default opacity-60">Termos</span>
          <span className="cursor-default opacity-60">Privacidade</span>
        </div>
      </div>
    </footer>
  )
}
