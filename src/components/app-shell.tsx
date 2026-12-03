'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, LogOut, Menu, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { CockpitMark } from '@/components/cockpit-mark'
import { DemoTourController } from '@/components/demo/demo-tour-controller'
import { MobileBottomNav } from '@/components/mobile-bottom-nav'
import { clearUserActivity } from '@/lib/services/user-activity-store'
import { clearGlobalSearchCache } from '@/lib/services/busca-global-service'

const RESULTADOS_SUB = [
  {
    href: '/app/resultados',
    label: 'Por cidade / bairro / seção',
    descricao: 'Resultados do candidato no território',
  },
  {
    href: '/app/comparativos',
    label: 'Comparativo de candidatos',
    descricao: 'Diferença seção a seção',
  },
  {
    href: '/app/evolucao',
    label: 'Evolução por candidato',
    descricao: 'Trajetória 2022 → 2024 → 2026',
  },
] as const

const NAV_TOP = [
  { href: '/app/cidade', label: 'Painel Eleitoral Cidade' },
  { href: '/app/explorar', label: 'Explorar' },
  { href: '/app/salvos', label: 'Salvos' },
  { href: '/app/conta', label: 'Conta' },
] as const

function linkAtivo(pathname: string, href: string): boolean {
  if (href === '/app') return pathname === '/app'
  if (href === '/app/conta' && pathname.startsWith('/app/assinatura')) return true
  return pathname === href || pathname.startsWith(`${href}/`)
}

type Props = {
  userId?: string | null
  email?: string | null
  children: ReactNode
}

export function AppShell({ userId, email, children }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState<boolean>(false)
  const [resultadosAberto, setResultadosAberto] = useState<boolean>(false)
  const [resultadosMobile, setResultadosMobile] = useState<boolean>(false)
  const dropRef = useRef<HTMLDivElement>(null)

  const isHome = pathname === '/app'
  const usesCleanMobileHeader =
    isHome ||
    pathname === '/app/explorar' ||
    pathname === '/app/resultados' ||
    pathname === '/app/comparativos' ||
    pathname === '/app/evolucao' ||
    pathname === '/app/cidade'
  const resultadosAtivo = RESULTADOS_SUB.some((item) => linkAtivo(pathname, item.href))

  useEffect(() => {
    setResultadosAberto(false)
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!dropRef.current?.contains(e.target as Node)) setResultadosAberto(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setResultadosAberto(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  async function logout() {
    clearUserActivity(userId)
    clearGlobalSearchCache()
    const supabase = createClient()
    await supabase.auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  return (
    <div className="min-h-[100dvh] overflow-x-hidden bg-cloud">
      {/* Na Home e em Resultados mobile, o cabeçalho claro integrado substitui a barra escura */}
      <header
        className={[
          'sticky top-0 z-40 border-b border-white/[0.06] bg-graphite',
          usesCleanMobileHeader ? 'hidden md:block' : 'block',
        ].join(' ')}
      >
        <div className="flex h-14 items-center gap-4 px-4 sm:px-6 lg:gap-6 lg:px-8">
          <Link href="/app" className="shrink-0">
            <CockpitMark tone="dark" showTagline={false} />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/app"
              className={`relative rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
                linkAtivo(pathname, '/app')
                  ? 'text-white'
                  : 'text-white/45 hover:bg-white/[0.05] hover:text-white/85'
              }`}
            >
              Início
              {linkAtivo(pathname, '/app') ? (
                <span className="absolute inset-x-3 -bottom-[13px] h-[2px] rounded-full bg-yellow" />
              ) : null}
            </Link>

            <div ref={dropRef} className="relative">
              <button
                type="button"
                aria-expanded={resultadosAberto}
                aria-haspopup="menu"
                onClick={() => setResultadosAberto((v) => !v)}
                className={`relative inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
                  resultadosAtivo
                    ? 'text-white'
                    : 'text-white/45 hover:bg-white/[0.05] hover:text-white/85'
                }`}
              >
                Resultados
                <ChevronDown
                  className={`h-3.5 w-3.5 opacity-70 transition ${
                    resultadosAberto ? 'rotate-180' : ''
                  }`}
                />
                {resultadosAtivo ? (
                  <span className="absolute inset-x-3 -bottom-[13px] h-[2px] rounded-full bg-yellow" />
                ) : null}
              </button>

              {resultadosAberto ? (
                <div
                  role="menu"
                  className="absolute left-0 top-[calc(100%+10px)] z-50 w-[300px] overflow-hidden rounded-xl border border-white/10 bg-[#2a2d31] py-1.5 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.55)]"
                >
                  {RESULTADOS_SUB.map((item) => {
                    const active = linkAtivo(pathname, item.href)
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setResultadosAberto(false)}
                        className={`block px-3.5 py-2.5 transition ${
                          active
                            ? 'bg-yellow/15 text-white'
                            : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <span className="block text-[13px] font-semibold">{item.label}</span>
                        <span className="mt-0.5 block text-[11px] text-white/40">
                          {item.descricao}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              ) : null}
            </div>

            {NAV_TOP.map((item) => {
              const active = linkAtivo(pathname, item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
                    active
                      ? 'text-white'
                      : 'text-white/45 hover:bg-white/[0.05] hover:text-white/85'
                  }`}
                >
                  {item.label}
                  {active ? (
                    <span className="absolute inset-x-3 -bottom-[13px] h-[2px] rounded-full bg-yellow" />
                  ) : null}
                </Link>
              )
            })}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <p className="hidden max-w-[220px] truncate text-[12px] text-white/40 lg:block">
              {email}
            </p>
            <button
              type="button"
              onClick={logout}
              className="hidden h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium text-white/55 transition hover:bg-white/[0.06] hover:text-white md:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
            <button
              type="button"
              aria-label={open ? 'Fechar menu' : 'Abrir menu'}
              onClick={() => setOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 text-white md:hidden"
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {open ? (
          <div className="border-t border-white/[0.06] px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              <Link
                href="/app"
                onClick={() => setOpen(false)}
                className={`rounded-lg px-3 py-2.5 text-[14px] font-medium ${
                  linkAtivo(pathname, '/app') ? 'bg-white/[0.08] text-white' : 'text-white/55'
                }`}
              >
                Início
              </Link>

              <button
                type="button"
                onClick={() => setResultadosMobile((v) => !v)}
                className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-[14px] font-medium ${
                  resultadosAtivo ? 'bg-white/[0.08] text-white' : 'text-white/55'
                }`}
              >
                Resultados
                <ChevronDown
                  className={`h-4 w-4 transition ${resultadosMobile || resultadosAtivo ? 'rotate-180' : ''}`}
                />
              </button>
              {(resultadosMobile || resultadosAtivo) && (
                <div className="mb-1 ml-2 space-y-0.5 border-l border-white/10 pl-2">
                  {RESULTADOS_SUB.map((item) => {
                    const active = linkAtivo(pathname, item.href)
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={`block rounded-lg px-3 py-2 text-[13px] font-medium ${
                          active ? 'bg-white/[0.08] text-white' : 'text-white/50'
                        }`}
                      >
                        {item.label}
                      </Link>
                    )
                  })}
                </div>
              )}

              {NAV_TOP.map((item) => {
                const active = linkAtivo(pathname, item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`rounded-lg px-3 py-2.5 text-[14px] font-medium ${
                      active ? 'bg-white/[0.08] text-white' : 'text-white/55'
                    }`}
                  >
                    {item.label}
                  </Link>
                )
              })}
              <button
                type="button"
                onClick={logout}
                className="mt-1 rounded-lg px-3 py-2.5 text-left text-[14px] font-medium text-white/55"
              >
                Sair
              </button>
            </div>
          </div>
        ) : null}
      </header>

      <main
        className={[
          'min-w-0 pb-24 md:pb-8',
          usesCleanMobileHeader
            ? 'px-5 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 md:pt-8 lg:px-8'
            : 'px-3 py-6 sm:px-5 lg:px-6 lg:py-7',
        ].join(' ')}
      >
        <div
          className={`mx-auto w-full min-w-0 ${
            pathname.startsWith('/app/cidade') ? 'max-w-[1680px]' : 'max-w-[1400px]'
          }`}
        >
          {children}
        </div>
      </main>

      <MobileBottomNav />

      <Suspense fallback={null}>
        <DemoTourController />
      </Suspense>
    </div>
  )
}
